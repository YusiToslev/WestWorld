namespace WestWorld.Core.Models.Products;

public class ProductListItemDto
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public decimal BasePrice { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public string CategoryId { get; set; } = string.Empty;
    public string CategoryName { get; set; } = string.Empty;
    public int TotalStock { get; set; }
    public bool IsInStock => TotalStock > 0;
    public bool IsFavorite { get; set; }
    public IEnumerable<string> AvailableSizes { get; set; } = Enumerable.Empty<string>();
    public IEnumerable<string> AvailableColors { get; set; } = Enumerable.Empty<string>();
}