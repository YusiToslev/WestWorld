using Microsoft.EntityFrameworkCore;
using WestWorld.Core.Exceptions;
using WestWorld.Core.Models.Addresses;
using WestWorld.Core.Models.Common;
using WestWorld.Core.Models.Orders;
using WestWorld.Core.Services.Interfaces;
using WestWorld.Data.Entities;
using WestWorld.Data.Repositories;

namespace WestWorld.Core.Services;

public class OrderService : IOrderService
{
    private static readonly Dictionary<string, string> AllowedStatuses = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Pending"] = "Pending",
        ["Processing"] = "Processing",
        ["Shipped"] = "Shipped",
        ["Delivered"] = "Delivered",
        ["Cancelled"] = "Cancelled"
    };

    private readonly IRepository<Order> _orderRepo;
    private readonly IRepository<CartItem> _cartRepo;
    private readonly IRepository<Address> _addressRepo;
    private readonly IRepository<ProductVariant> _variantRepo;

    public OrderService(
        IRepository<Order> orderRepo,
        IRepository<CartItem> cartRepo,
        IRepository<Address> addressRepo,
        IRepository<ProductVariant> variantRepo)
    {
        _orderRepo = orderRepo;
        _cartRepo = cartRepo;
        _addressRepo = addressRepo;
        _variantRepo = variantRepo;
    }

    public async Task<OrderDetailDto> PlaceOrderAsync(string userId, CreateOrderDto dto)
    {
        var address = await _addressRepo.GetByIdAsync(dto.ShippingAddressId)
            ?? throw new NotFoundException($"Shipping address with ID '{dto.ShippingAddressId}' was not found.");

        if (address.UserId != userId)
        {
            throw new ForbiddenException("You can only ship orders to your own saved addresses.");
        }

        var cartItems = await _cartRepo.All()
            .Include(ci => ci.ProductVariant)
                .ThenInclude(v => v.Product)
            .Where(ci => ci.UserId == userId)
            .ToListAsync();

        if (cartItems.Count == 0)
        {
            throw new BadRequestException("Your shopping cart is empty.");
        }

        // Verify live stock for every item before committing anything
        var stockErrors = new List<string>();
        foreach (var item in cartItems)
        {
            if (item.ProductVariant.StockQuantity < item.Quantity)
            {
                stockErrors.Add(
                    $"'{item.ProductVariant.Product.Name}' (SKU: {item.ProductVariant.Sku}) has only {item.ProductVariant.StockQuantity} left in stock.");
            }
        }

        if (stockErrors.Count > 0)
        {
            throw new ConflictException("Insufficient stock for one or more items in your cart.", stockErrors);
        }

        var order = new Order
        {
            UserId = userId,
            ShippingAddressId = address.Id,
            OrderDate = DateTime.UtcNow,
            Status = "Pending"
        };

        decimal totalAmount = 0m;
        foreach (var item in cartItems)
        {
            var unitPrice = item.ProductVariant.Product.BasePrice;
            totalAmount += unitPrice * item.Quantity;

            order.OrderItems.Add(new OrderItem
            {
                ProductVariantId = item.ProductVariantId,
                Quantity = item.Quantity,
                UnitPrice = unitPrice
            });

            item.ProductVariant.StockQuantity -= item.Quantity;
            _variantRepo.Update(item.ProductVariant);
        }

        order.TotalAmount = Math.Round(totalAmount, 2, MidpointRounding.AwayFromZero);

        await _orderRepo.AddAsync(order);
        _cartRepo.DeleteRange(cartItems);

        // Single SaveChangesAsync wraps Order creation, stock updates, and cart clearing in one transaction
        await _orderRepo.SaveChangesAsync();

        return await GetOrderDetailInternalAsync(order.Id);
    }

    public async Task<IEnumerable<OrderSummaryDto>> GetMyOrdersAsync(string userId)
    {
        return await _orderRepo.AllReadOnly()
            .Where(o => o.UserId == userId)
            .OrderByDescending(o => o.OrderDate)
            .Select(o => new OrderSummaryDto
            {
                Id = o.Id,
                UserId = o.UserId,
                CustomerName = (o.User.FirstName + " " + o.User.LastName).Trim(),
                CustomerEmail = o.User.Email ?? string.Empty,
                OrderDate = o.OrderDate,
                Status = o.Status,
                PromoCode = o.PromoCode != null ? o.PromoCode.Code : null,
                TotalAmount = o.TotalAmount,
                ItemCount = o.OrderItems.Sum(oi => oi.Quantity)
            })
            .ToListAsync();
    }

    public async Task<OrderDetailDto> GetOrderByIdAsync(
        string orderId,
        string currentUserId,
        bool isStaffOrAdmin)
    {
        var order = await GetOrderDetailInternalAsync(orderId);

        if (!isStaffOrAdmin && order.UserId != currentUserId)
        {
            throw new ForbiddenException("You do not have permission to view this order.");
        }

        return order;
    }

    public async Task<OrderDetailDto> CancelMyOrderAsync(string orderId, string userId)
    {
        var order = await _orderRepo.All()
            .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.ProductVariant)
            .FirstOrDefaultAsync(o => o.Id == orderId)
            ?? throw new NotFoundException($"Order with ID '{orderId}' was not found.");

        if (order.UserId != userId)
        {
            throw new ForbiddenException("You do not have permission to cancel this order.");
        }

        if (!string.Equals(order.Status, "Pending", StringComparison.OrdinalIgnoreCase))
        {
            throw new BadRequestException(
                $"Cannot cancel order because its current status is '{order.Status}'. Only 'Pending' orders can be cancelled.");
        }

        order.Status = "Cancelled";
        RestoreStock(order.OrderItems);

        _orderRepo.Update(order);
        await _orderRepo.SaveChangesAsync();

        return await GetOrderDetailInternalAsync(order.Id);
    }

    public async Task<PagedResultDto<OrderSummaryDto>> GetAllOrdersAsync(OrderFilterDto filter)
    {
        var page = filter.Page < 1 ? 1 : filter.Page;
        var pageSize = filter.PageSize is < 1 or > 50 ? 15 : filter.PageSize;

        var query = _orderRepo.AllReadOnly();

        if (!string.IsNullOrWhiteSpace(filter.Status))
        {
            var status = filter.Status.Trim().ToLower();
            query = query.Where(o => o.Status.ToLower() == status);
        }

        if (!string.IsNullOrWhiteSpace(filter.CustomerEmail))
        {
            var emailTerm = filter.CustomerEmail.Trim().ToLower();
            query = query.Where(o => o.User.Email != null && o.User.Email.ToLower().Contains(emailTerm));
        }

        if (filter.FromDate.HasValue)
        {
            query = query.Where(o => o.OrderDate >= filter.FromDate.Value);
        }

        if (filter.ToDate.HasValue)
        {
            var exclusiveEnd = filter.ToDate.Value.TimeOfDay == TimeSpan.Zero
                ? filter.ToDate.Value.Date.AddDays(1)
                : filter.ToDate.Value;

            query = query.Where(o => o.OrderDate < exclusiveEnd);
        }

        var totalCount = await query.CountAsync();

        var items = await query
            .OrderByDescending(o => o.OrderDate)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(o => new OrderSummaryDto
            {
                Id = o.Id,
                UserId = o.UserId,
                CustomerName = (o.User.FirstName + " " + o.User.LastName).Trim(),
                CustomerEmail = o.User.Email ?? string.Empty,
                OrderDate = o.OrderDate,
                Status = o.Status,
                PromoCode = o.PromoCode != null ? o.PromoCode.Code : null,
                TotalAmount = o.TotalAmount,
                ItemCount = o.OrderItems.Sum(oi => oi.Quantity)
            })
            .ToListAsync();

        return new PagedResultDto<OrderSummaryDto>
        {
            Items = items,
            Page = page,
            PageSize = pageSize,
            TotalCount = totalCount
        };
    }

    public async Task<OrderDetailDto> UpdateOrderStatusAsync(string orderId, UpdateOrderStatusDto dto)
    {
        if (!AllowedStatuses.TryGetValue(dto.Status.Trim(), out var canonicalStatus))
        {
            throw new BadRequestException(
                $"Invalid order status '{dto.Status}'. Allowed values: Pending, Processing, Shipped, Delivered, Cancelled.");
        }

        var order = await _orderRepo.All()
            .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.ProductVariant)
            .FirstOrDefaultAsync(o => o.Id == orderId)
            ?? throw new NotFoundException($"Order with ID '{orderId}' was not found.");

        if (string.Equals(order.Status, canonicalStatus, StringComparison.OrdinalIgnoreCase))
        {
            return await GetOrderDetailInternalAsync(order.Id);
        }

        if (order.Status is "Cancelled" or "Delivered")
        {
            throw new BadRequestException(
                $"Order status cannot be changed once it is '{order.Status}'.");
        }

        if (canonicalStatus == "Cancelled")
        {
            RestoreStock(order.OrderItems);
        }

        order.Status = canonicalStatus;
        _orderRepo.Update(order);
        await _orderRepo.SaveChangesAsync();

        return await GetOrderDetailInternalAsync(order.Id);
    }

    public async Task DeleteOrderAsync(string orderId)
    {
        var order = await _orderRepo.All()
            .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.ProductVariant)
            .FirstOrDefaultAsync(o => o.Id == orderId)
            ?? throw new NotFoundException($"Order with ID '{orderId}' was not found.");

        // Restore stock if the order was active (not already cancelled or delivered)
        if (order.Status is not ("Cancelled" or "Delivered"))
        {
            RestoreStock(order.OrderItems);
        }

        _orderRepo.Delete(order);
        await _orderRepo.SaveChangesAsync();
    }

    private void RestoreStock(IEnumerable<OrderItem> orderItems)
    {
        foreach (var item in orderItems)
        {
            item.ProductVariant.StockQuantity += item.Quantity;
            _variantRepo.Update(item.ProductVariant);
        }
    }

    private async Task<OrderDetailDto> GetOrderDetailInternalAsync(string orderId)
    {
        var order = await _orderRepo.AllReadOnly()
            .Include(o => o.User)
            .Include(o => o.ShippingAddress)
            .Include(o => o.PromoCode)
            .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.ProductVariant)
                    .ThenInclude(v => v.Product)
            .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.ProductVariant)
                    .ThenInclude(v => v.Size)
            .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.ProductVariant)
                    .ThenInclude(v => v.Color)
            .AsSplitQuery()
            .FirstOrDefaultAsync(o => o.Id == orderId)
            ?? throw new NotFoundException($"Order with ID '{orderId}' was not found.");

        var items = order.OrderItems.Select(oi => new OrderItemDto
        {
            Id = oi.Id,
            ProductVariantId = oi.ProductVariantId,
            ProductId = oi.ProductVariant.ProductId,
            ProductName = oi.ProductVariant.Product.Name,
            ImageUrl = oi.ProductVariant.Product.ImageUrl,
            SizeName = oi.ProductVariant.Size.Name,
            ColorName = oi.ProductVariant.Color.Name,
            Sku = oi.ProductVariant.Sku,
            Quantity = oi.Quantity,
            UnitPrice = oi.UnitPrice
        }).ToList();

        return new OrderDetailDto
        {
            Id = order.Id,
            UserId = order.UserId,
            CustomerName = $"{order.User.FirstName} {order.User.LastName}".Trim(),
            CustomerEmail = order.User.Email ?? string.Empty,
            OrderDate = order.OrderDate,
            Status = order.Status,
            Subtotal = items.Sum(i => i.LineTotal),
            PromoCode = order.PromoCode?.Code,
            DiscountPercentage = order.PromoCode?.DiscountPercentage,
            TotalAmount = order.TotalAmount,
            ShippingAddress = new AddressDto
            {
                Id = order.ShippingAddress.Id,
                Street = order.ShippingAddress.Street,
                City = order.ShippingAddress.City,
                PostalCode = order.ShippingAddress.PostalCode,
                PhoneNumber = order.ShippingAddress.PhoneNumber,
                IsUsedInOrders = true
            },
            Items = items
        };
    }
}