namespace WestWorld.Core.Models.Orders;

public class OrderSummaryDto
{
    public string Id { get; set; } = string.Empty;
    public string UserId { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public string CustomerEmail { get; set; } = string.Empty;
    public DateTime OrderDate { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? PromoCode { get; set; }
    public decimal TotalAmount { get; set; }
    public int ItemCount { get; set; }
}