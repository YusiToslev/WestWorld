using System.ComponentModel.DataAnnotations;

namespace WestWorld.Core.Models.Cart;

public class UpdateCartItemDto
{
    [Required]
    [Range(0, 100)]
    public int Quantity { get; set; }
}