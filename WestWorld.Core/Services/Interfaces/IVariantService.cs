using WestWorld.Core.Models.Products;

namespace WestWorld.Core.Services.Interfaces;

public interface IVariantService
{
    Task<IEnumerable<ProductVariantDto>> GetByProductIdAsync(string productId);
    Task<ProductVariantDto> AddAsync(string productId, CreateVariantDto dto);
    Task<ProductVariantDto> UpdateAsync(string productId, string variantId, UpdateVariantDto dto);
    Task DeleteAsync(string productId, string variantId);
}