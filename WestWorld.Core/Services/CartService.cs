using Microsoft.EntityFrameworkCore;
using WestWorld.Core.Exceptions;
using WestWorld.Core.Models.Cart;
using WestWorld.Core.Services.Interfaces;
using WestWorld.Data.Entities;
using WestWorld.Data.Repositories;

namespace WestWorld.Core.Services;

public class CartService : ICartService
{
    private readonly IRepository<CartItem> _cartRepo;
    private readonly IRepository<ProductVariant> _variantRepo;

    public CartService(
        IRepository<CartItem> cartRepo,
        IRepository<ProductVariant> variantRepo)
    {
        _cartRepo = cartRepo;
        _variantRepo = variantRepo;
    }

    public async Task<CartDto> GetCartAsync(string userId)
    {
        var items = await _cartRepo.AllReadOnly()
            .Include(ci => ci.ProductVariant)
                .ThenInclude(v => v.Product)
            .Include(ci => ci.ProductVariant)
                .ThenInclude(v => v.Size)
            .Include(ci => ci.ProductVariant)
                .ThenInclude(v => v.Color)
            .Where(ci => ci.UserId == userId)
            .OrderBy(ci => ci.ProductVariant.Product.Name)
            .Select(ci => new CartItemDto
            {
                Id = ci.Id,
                ProductVariantId = ci.ProductVariantId,
                ProductId = ci.ProductVariant.ProductId,
                ProductName = ci.ProductVariant.Product.Name,
                ImageUrl = ci.ProductVariant.Product.ImageUrl,
                SizeName = ci.ProductVariant.Size.Name,
                ColorName = ci.ProductVariant.Color.Name,
                ColorHexCode = ci.ProductVariant.Color.HexCode,
                Sku = ci.ProductVariant.Sku,
                UnitPrice = ci.ProductVariant.Product.BasePrice,
                Quantity = ci.Quantity,
                AvailableStock = ci.ProductVariant.StockQuantity
            })
            .ToListAsync();

        return new CartDto { Items = items };
    }

    public async Task<CartDto> AddToCartAsync(string userId, AddToCartDto dto)
    {
        var variant = await _variantRepo.GetByIdAsync(dto.ProductVariantId)
            ?? throw new NotFoundException($"Product variant with ID '{dto.ProductVariantId}' was not found.");

        if (variant.StockQuantity <= 0)
        {
            throw new BadRequestException("This product variant is currently out of stock.");
        }

        var existingItem = await _cartRepo.All()
            .FirstOrDefaultAsync(ci => ci.UserId == userId && ci.ProductVariantId == dto.ProductVariantId);

        var targetQuantity = (existingItem?.Quantity ?? 0) + dto.Quantity;
        if (targetQuantity > variant.StockQuantity)
        {
            throw new BadRequestException(
                $"Only {variant.StockQuantity} unit(s) available in stock for SKU '{variant.Sku}'.");
        }

        if (existingItem is not null)
        {
            existingItem.Quantity = targetQuantity;
            _cartRepo.Update(existingItem);
        }
        else
        {
            await _cartRepo.AddAsync(new CartItem
            {
                UserId = userId,
                ProductVariantId = dto.ProductVariantId,
                Quantity = dto.Quantity
            });
        }

        await _cartRepo.SaveChangesAsync();
        return await GetCartAsync(userId);
    }

    public async Task<CartDto> UpdateCartItemAsync(
        string userId,
        string cartItemId,
        UpdateCartItemDto dto)
    {
        var cartItem = await _cartRepo.All()
            .Include(ci => ci.ProductVariant)
            .FirstOrDefaultAsync(ci => ci.Id == cartItemId)
            ?? throw new NotFoundException($"Cart item with ID '{cartItemId}' was not found.");

        if (cartItem.UserId != userId)
        {
            throw new ForbiddenException("You do not have permission to modify this cart item.");
        }

        if (dto.Quantity == 0)
        {
            _cartRepo.Delete(cartItem);
            await _cartRepo.SaveChangesAsync();
            return await GetCartAsync(userId);
        }

        if (dto.Quantity > cartItem.ProductVariant.StockQuantity)
        {
            throw new BadRequestException(
                $"Only {cartItem.ProductVariant.StockQuantity} unit(s) available in stock for SKU '{cartItem.ProductVariant.Sku}'.");
        }

        cartItem.Quantity = dto.Quantity;
        _cartRepo.Update(cartItem);
        await _cartRepo.SaveChangesAsync();

        return await GetCartAsync(userId);
    }

    public async Task<CartDto> RemoveCartItemAsync(string userId, string cartItemId)
    {
        var cartItem = await _cartRepo.GetByIdAsync(cartItemId)
            ?? throw new NotFoundException($"Cart item with ID '{cartItemId}' was not found.");

        if (cartItem.UserId != userId)
        {
            throw new ForbiddenException("You do not have permission to remove this cart item.");
        }

        _cartRepo.Delete(cartItem);
        await _cartRepo.SaveChangesAsync();

        return await GetCartAsync(userId);
    }

    public async Task ClearCartAsync(string userId)
    {
        var items = await _cartRepo.All()
            .Where(ci => ci.UserId == userId)
            .ToListAsync();

        if (items.Count > 0)
        {
            _cartRepo.DeleteRange(items);
            await _cartRepo.SaveChangesAsync();
        }
    }
}