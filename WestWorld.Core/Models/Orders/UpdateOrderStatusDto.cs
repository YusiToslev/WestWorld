using System.ComponentModel.DataAnnotations;

namespace WestWorld.Core.Models.Orders;

public class UpdateOrderStatusDto
{
    [Required]
    [MaxLength(30)]
    public string Status { get; set; } = string.Empty;
}