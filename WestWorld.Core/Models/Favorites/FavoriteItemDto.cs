namespace WestWorld.Core.Models.Favorites;

public class FavoriteItemDto
{
    public string Id { get; set; } = string.Empty;
    public string ProductId { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public decimal BasePrice { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public string CategoryName { get; set; } = string.Empty;
    public int TotalStock { get; set; }
    public bool IsInStock => TotalStock > 0;
}