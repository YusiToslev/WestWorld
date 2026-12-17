using WestWorld.Core.Models.Addresses;

namespace WestWorld.Core.Models.Orders;

public class OrderDetailDto
{
    public string Id { get; set; } = string.Empty;
    public string UserId { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public string CustomerEmail { get; set; } = string.Empty;
    public DateTime OrderDate { get; set; }
    public string Status { get; set; } = string.Empty;
    public decimal Subtotal { get; set; }
    public string? PromoCode { get; set; }
    public decimal? DiscountPercentage { get; set; }
    public decimal TotalAmount { get; set; }
    public AddressDto ShippingAddress { get; set; } = null!;
    public IEnumerable<OrderItemDto> Items { get; set; } = Enumerable.Empty<OrderItemDto>();
}