namespace WestWorld.Core.Models.Products;

public class ProductQueryDto
{
    public string? Search { get; set; }
    public string? CategoryId { get; set; }
    public string? SizeId { get; set; }
    public string? ColorId { get; set; }
    public decimal? MinPrice { get; set; }
    public decimal? MaxPrice { get; set; }
    public bool? InStockOnly { get; set; }
    public string? SortBy { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 12;
}