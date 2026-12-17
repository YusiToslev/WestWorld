namespace WestWorld.Core.Models.Products;

public class ProductVariantDto
{
    public string Id { get; set; } = string.Empty;
    public string ProductId { get; set; } = string.Empty;
    public string SizeId { get; set; } = string.Empty;
    public string SizeName { get; set; } = string.Empty;
    public string ColorId { get; set; } = string.Empty;
    public string ColorName { get; set; } = string.Empty;
    public string ColorHexCode { get; set; } = string.Empty;
    public int StockQuantity { get; set; }
    public string Sku { get; set; } = string.Empty;
    public bool IsInStock => StockQuantity > 0;
}