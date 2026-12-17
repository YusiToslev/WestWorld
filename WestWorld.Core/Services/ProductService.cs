using Microsoft.EntityFrameworkCore;
using WestWorld.Core.Exceptions;
using WestWorld.Core.Models.Common;
using WestWorld.Core.Models.Products;
using WestWorld.Core.Services.Interfaces;
using WestWorld.Data.Entities;
using WestWorld.Data.Repositories;

namespace WestWorld.Core.Services;

public class ProductService : IProductService
{
    private readonly IRepository<Product> _productRepo;
    private readonly IRepository<Category> _categoryRepo;
    private readonly IRepository<Favorite> _favoriteRepo;
    private readonly IRepository<OrderItem> _orderItemRepo;

    public ProductService(
        IRepository<Product> productRepo,
        IRepository<Category> categoryRepo,
        IRepository<Favorite> favoriteRepo,
        IRepository<OrderItem> orderItemRepo)
    {
        _productRepo = productRepo;
        _categoryRepo = categoryRepo;
        _favoriteRepo = favoriteRepo;
        _orderItemRepo = orderItemRepo;
    }

    public async Task<PagedResultDto<ProductListItemDto>> GetProductsAsync(
        ProductQueryDto query,
        string? currentUserId)
    {
        var page = query.Page < 1 ? 1 : query.Page;
        var pageSize = query.PageSize is < 1 or > 50 ? 12 : query.PageSize;

        var productsQuery = _productRepo.AllReadOnly()
            .Include(p => p.Category)
            .Include(p => p.Variants)
                .ThenInclude(v => v.Size)
            .Include(p => p.Variants)
                .ThenInclude(v => v.Color)
            .AsSplitQuery()
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim().ToLower();
            productsQuery = productsQuery.Where(p =>
                p.Name.ToLower().Contains(term) ||
                p.Description.ToLower().Contains(term) ||
                p.Category.Name.ToLower().Contains(term) ||
                p.Variants.Any(v => v.Sku.ToLower().Contains(term)));
        }

        if (!string.IsNullOrWhiteSpace(query.CategoryId))
        {
            productsQuery = productsQuery.Where(p => p.CategoryId == query.CategoryId);
        }

        if (!string.IsNullOrWhiteSpace(query.SizeId))
        {
            productsQuery = productsQuery.Where(p => p.Variants.Any(v => v.SizeId == query.SizeId));
        }

        if (!string.IsNullOrWhiteSpace(query.ColorId))
        {
            productsQuery = productsQuery.Where(p => p.Variants.Any(v => v.ColorId == query.ColorId));
        }

        if (query.MinPrice.HasValue)
        {
            productsQuery = productsQuery.Where(p => p.BasePrice >= query.MinPrice.Value);
        }

        if (query.MaxPrice.HasValue)
        {
            productsQuery = productsQuery.Where(p => p.BasePrice <= query.MaxPrice.Value);
        }

        if (query.InStockOnly == true)
        {
            productsQuery = productsQuery.Where(p => p.Variants.Any(v => v.StockQuantity > 0));
        }

        var totalCount = await productsQuery.CountAsync();

        productsQuery = query.SortBy?.Trim().ToLower() switch
        {
            "price_asc" => productsQuery.OrderBy(p => p.BasePrice).ThenBy(p => p.Name),
            "price_desc" => productsQuery.OrderByDescending(p => p.BasePrice).ThenBy(p => p.Name),
            "name_desc" => productsQuery.OrderByDescending(p => p.Name),
            _ => productsQuery.OrderBy(p => p.Name)
        };

        var pagedProducts = await productsQuery
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        HashSet<string> favoriteProductIds = [];
        if (!string.IsNullOrWhiteSpace(currentUserId) && pagedProducts.Count > 0)
        {
            var productIds = pagedProducts.Select(p => p.Id).ToList();
            var favIds = await _favoriteRepo.AllReadOnly()
                .Where(f => f.UserId == currentUserId && productIds.Contains(f.ProductId))
                .Select(f => f.ProductId)
                .ToListAsync();

            favoriteProductIds = [.. favIds];
        }

        var items = pagedProducts.Select(p => new ProductListItemDto
        {
            Id = p.Id,
            Name = p.Name,
            BasePrice = p.BasePrice,
            ImageUrl = p.ImageUrl,
            CategoryId = p.CategoryId,
            CategoryName = p.Category.Name,
            TotalStock = p.Variants.Sum(v => v.StockQuantity),
            IsFavorite = favoriteProductIds.Contains(p.Id),
            AvailableSizes = p.Variants
                .Select(v => v.Size.Name)
                .Distinct()
                .OrderBy(s => s)
                .ToList(),
            AvailableColors = p.Variants
                .Select(v => v.Color.Name)
                .Distinct()
                .OrderBy(c => c)
                .ToList()
        }).ToList();

        return new PagedResultDto<ProductListItemDto>
        {
            Items = items,
            Page = page,
            PageSize = pageSize,
            TotalCount = totalCount
        };
    }

    public async Task<ProductDetailDto> GetProductByIdAsync(string id, string? currentUserId)
    {
        var product = await _productRepo.AllReadOnly()
            .Include(p => p.Category)
            .Include(p => p.Variants)
                .ThenInclude(v => v.Size)
            .Include(p => p.Variants)
                .ThenInclude(v => v.Color)
            .AsSplitQuery()
            .FirstOrDefaultAsync(p => p.Id == id)
            ?? throw new NotFoundException($"Product with ID '{id}' was not found.");

        var isFavorite = !string.IsNullOrWhiteSpace(currentUserId) &&
            await _favoriteRepo.AllReadOnly()
                .AnyAsync(f => f.UserId == currentUserId && f.ProductId == id);

        return MapToProductDetailDto(product, isFavorite);
    }

    public async Task<ProductDetailDto> CreateProductAsync(CreateProductDto dto)
    {
        var category = await _categoryRepo.GetByIdAsync(dto.CategoryId)
            ?? throw new NotFoundException($"Category with ID '{dto.CategoryId}' was not found.");

        var product = new Product
        {
            Name = dto.Name.Trim(),
            Description = dto.Description.Trim(),
            BasePrice = dto.BasePrice,
            ImageUrl = dto.ImageUrl.Trim(),
            CategoryId = category.Id
        };

        await _productRepo.AddAsync(product);
        await _productRepo.SaveChangesAsync();

        product.Category = category;
        return MapToProductDetailDto(product, isFavorite: false);
    }

    public async Task<ProductDetailDto> UpdateProductAsync(string id, UpdateProductDto dto)
    {
        var product = await _productRepo.GetByIdAsync(id)
            ?? throw new NotFoundException($"Product with ID '{id}' was not found.");

        var categoryExists = await _categoryRepo.AllReadOnly()
            .AnyAsync(c => c.Id == dto.CategoryId);

        if (!categoryExists)
        {
            throw new NotFoundException($"Category with ID '{dto.CategoryId}' was not found.");
        }

        product.Name = dto.Name.Trim();
        product.Description = dto.Description.Trim();
        product.BasePrice = dto.BasePrice;
        product.ImageUrl = dto.ImageUrl.Trim();
        product.CategoryId = dto.CategoryId;

        _productRepo.Update(product);
        await _productRepo.SaveChangesAsync();

        return await GetProductByIdAsync(id, currentUserId: null);
    }

    public async Task DeleteProductAsync(string id)
    {
        var product = await _productRepo.GetByIdAsync(id)
            ?? throw new NotFoundException($"Product with ID '{id}' was not found.");

        var isReferencedInOrders = await _orderItemRepo.AllReadOnly()
            .AnyAsync(oi => oi.ProductVariant.ProductId == id);

        if (isReferencedInOrders)
        {
            throw new ConflictException(
                "Cannot delete a product that has already been purchased in existing orders.");
        }

        _productRepo.Delete(product);
        await _productRepo.SaveChangesAsync();
    }

    private static ProductDetailDto MapToProductDetailDto(Product product, bool isFavorite) => new()
    {
        Id = product.Id,
        Name = product.Name,
        Description = product.Description,
        BasePrice = product.BasePrice,
        ImageUrl = product.ImageUrl,
        CategoryId = product.CategoryId,
        CategoryName = product.Category.Name,
        TotalStock = product.Variants.Sum(v => v.StockQuantity),
        IsFavorite = isFavorite,
        Variants = product.Variants
            .OrderBy(v => v.Size.Name)
            .ThenBy(v => v.Color.Name)
            .Select(v => new ProductVariantDto
            {
                Id = v.Id,
                ProductId = v.ProductId,
                SizeId = v.SizeId,
                SizeName = v.Size.Name,
                ColorId = v.ColorId,
                ColorName = v.Color.Name,
                ColorHexCode = v.Color.HexCode,
                StockQuantity = v.StockQuantity,
                Sku = v.Sku
            })
            .ToList()
    };
}