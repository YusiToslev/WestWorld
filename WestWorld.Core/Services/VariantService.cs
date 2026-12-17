using Microsoft.EntityFrameworkCore;
using WestWorld.Core.Exceptions;
using WestWorld.Core.Models.Products;
using WestWorld.Core.Services.Interfaces;
using WestWorld.Data.Entities;
using WestWorld.Data.Repositories;

namespace WestWorld.Core.Services;

public class VariantService : IVariantService
{
    private readonly IRepository<ProductVariant> _variantRepo;
    private readonly IRepository<Product> _productRepo;
    private readonly IRepository<Size> _sizeRepo;
    private readonly IRepository<Color> _colorRepo;
    private readonly IRepository<OrderItem> _orderItemRepo;

    public VariantService(
        IRepository<ProductVariant> variantRepo,
        IRepository<Product> productRepo,
        IRepository<Size> sizeRepo,
        IRepository<Color> colorRepo,
        IRepository<OrderItem> orderItemRepo)
    {
        _variantRepo = variantRepo;
        _productRepo = productRepo;
        _sizeRepo = sizeRepo;
        _colorRepo = colorRepo;
        _orderItemRepo = orderItemRepo;
    }

    public async Task<IEnumerable<ProductVariantDto>> GetByProductIdAsync(string productId)
    {
        var productExists = await _productRepo.AllReadOnly()
            .AnyAsync(p => p.Id == productId);

        if (!productExists)
        {
            throw new NotFoundException($"Product with ID '{productId}' was not found.");
        }

        var variants = await _variantRepo.AllReadOnly()
            .Include(v => v.Size)
            .Include(v => v.Color)
            .Where(v => v.ProductId == productId)
            .OrderBy(v => v.Size.Name)
            .ThenBy(v => v.Color.Name)
            .ToListAsync();

        return variants.Select(MapToVariantDto);
    }

    public async Task<ProductVariantDto> AddAsync(string productId, CreateVariantDto dto)
    {
        var productExists = await _productRepo.AllReadOnly()
            .AnyAsync(p => p.Id == productId);

        if (!productExists)
        {
            throw new NotFoundException($"Product with ID '{productId}' was not found.");
        }

        var size = await _sizeRepo.GetByIdAsync(dto.SizeId)
            ?? throw new NotFoundException($"Size with ID '{dto.SizeId}' was not found.");

        var color = await _colorRepo.GetByIdAsync(dto.ColorId)
            ?? throw new NotFoundException($"Color with ID '{dto.ColorId}' was not found.");

        var combinationExists = await _variantRepo.AllReadOnly()
            .AnyAsync(v => v.ProductId == productId && v.SizeId == dto.SizeId && v.ColorId == dto.ColorId);

        if (combinationExists)
        {
            throw new ConflictException(
                $"A variant with size '{size.Name}' and color '{color.Name}' already exists for this product.");
        }

        var normalizedSku = dto.Sku.Trim().ToUpperInvariant();
        var skuExists = await _variantRepo.AllReadOnly()
            .AnyAsync(v => v.Sku.ToUpper() == normalizedSku);

        if (skuExists)
        {
            throw new ConflictException($"A product variant with SKU '{normalizedSku}' already exists.");
        }

        var variant = new ProductVariant
        {
            ProductId = productId,
            SizeId = size.Id,
            ColorId = color.Id,
            StockQuantity = dto.StockQuantity,
            Sku = normalizedSku
        };

        await _variantRepo.AddAsync(variant);
        await _variantRepo.SaveChangesAsync();

        variant.Size = size;
        variant.Color = color;
        return MapToVariantDto(variant);
    }

    public async Task<ProductVariantDto> UpdateAsync(
        string productId,
        string variantId,
        UpdateVariantDto dto)
    {
        var variant = await _variantRepo.All()
            .FirstOrDefaultAsync(v => v.Id == variantId && v.ProductId == productId)
            ?? throw new NotFoundException(
                $"Variant with ID '{variantId}' was not found for product '{productId}'.");

        var size = await _sizeRepo.GetByIdAsync(dto.SizeId)
            ?? throw new NotFoundException($"Size with ID '{dto.SizeId}' was not found.");

        var color = await _colorRepo.GetByIdAsync(dto.ColorId)
            ?? throw new NotFoundException($"Color with ID '{dto.ColorId}' was not found.");

        var duplicateCombination = await _variantRepo.AllReadOnly()
            .AnyAsync(v =>
                v.Id != variantId &&
                v.ProductId == productId &&
                v.SizeId == dto.SizeId &&
                v.ColorId == dto.ColorId);

        if (duplicateCombination)
        {
            throw new ConflictException(
                $"Another variant with size '{size.Name}' and color '{color.Name}' already exists for this product.");
        }

        var normalizedSku = dto.Sku.Trim().ToUpperInvariant();
        var duplicateSku = await _variantRepo.AllReadOnly()
            .AnyAsync(v => v.Id != variantId && v.Sku.ToUpper() == normalizedSku);

        if (duplicateSku)
        {
            throw new ConflictException($"A product variant with SKU '{normalizedSku}' already exists.");
        }

        variant.SizeId = size.Id;
        variant.ColorId = color.Id;
        variant.StockQuantity = dto.StockQuantity;
        variant.Sku = normalizedSku;

        _variantRepo.Update(variant);
        await _variantRepo.SaveChangesAsync();

        variant.Size = size;
        variant.Color = color;
        return MapToVariantDto(variant);
    }

    public async Task DeleteAsync(string productId, string variantId)
    {
        var variant = await _variantRepo.All()
            .FirstOrDefaultAsync(v => v.Id == variantId && v.ProductId == productId)
            ?? throw new NotFoundException(
                $"Variant with ID '{variantId}' was not found for product '{productId}'.");

        var isReferencedInOrders = await _orderItemRepo.AllReadOnly()
            .AnyAsync(oi => oi.ProductVariantId == variantId);

        if (isReferencedInOrders)
        {
            throw new ConflictException(
                "Cannot delete a product variant that is referenced in existing orders. Set its stock to 0 instead.");
        }

        _variantRepo.Delete(variant);
        await _variantRepo.SaveChangesAsync();
    }

    private static ProductVariantDto MapToVariantDto(ProductVariant variant) => new()
    {
        Id = variant.Id,
        ProductId = variant.ProductId,
        SizeId = variant.SizeId,
        SizeName = variant.Size.Name,
        ColorId = variant.ColorId,
        ColorName = variant.Color.Name,
        ColorHexCode = variant.Color.HexCode,
        StockQuantity = variant.StockQuantity,
        Sku = variant.Sku
    };
}