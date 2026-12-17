using WestWorld.Core.Models.Common;
using WestWorld.Core.Models.Products;

namespace WestWorld.Core.Services.Interfaces;

public interface IProductService
{
    Task<PagedResultDto<ProductListItemDto>> GetProductsAsync(ProductQueryDto query, string? currentUserId);
    Task<ProductDetailDto> GetProductByIdAsync(string id, string? currentUserId);
    Task<ProductDetailDto> CreateProductAsync(CreateProductDto dto);
    Task<ProductDetailDto> UpdateProductAsync(string id, UpdateProductDto dto);
    Task DeleteProductAsync(string id);
}