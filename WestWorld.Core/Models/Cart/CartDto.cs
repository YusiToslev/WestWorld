namespace WestWorld.Core.Models.Cart;

public class CartDto
{
    public IEnumerable<CartItemDto> Items { get; set; } = Enumerable.Empty<CartItemDto>();
    public int TotalItems => Items.Sum(i => i.Quantity);
    public decimal Subtotal => Items.Sum(i => i.LineTotal);
    public bool HasStockIssues => Items.Any(i => !i.IsStockSufficient);
}