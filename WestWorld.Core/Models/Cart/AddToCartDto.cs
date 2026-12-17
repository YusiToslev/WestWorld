using System.ComponentModel.DataAnnotations;

namespace WestWorld.Core.Models.Cart;

public class AddToCartDto
{
    [Required]
    public string ProductVariantId { get; set; } = string.Empty;

    [Required]
    [Range(1, 100)]
    public int Quantity { get; set; } = 1;
}