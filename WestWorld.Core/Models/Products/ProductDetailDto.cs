namespace WestWorld.Core.Models.Products;

public class ProductDetailDto
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public decimal BasePrice { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public string CategoryId { get; set; } = string.Empty;
    public string CategoryName { get; set; } = string.Empty;
    public int TotalStock { get; set; }
    public bool IsInStock => TotalStock > 0;
    public bool IsFavorite { get; set; }
    public IEnumerable<ProductVariantDto> Variants { get; set; } = Enumerable.Empty<ProductVariantDto>();
}