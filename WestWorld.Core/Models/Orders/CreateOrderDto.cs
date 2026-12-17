using System.ComponentModel.DataAnnotations;

namespace WestWorld.Core.Models.Orders;

public class CreateOrderDto
{
    [Required]
    public string ShippingAddressId { get; set; } = string.Empty;
}