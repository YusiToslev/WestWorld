using System.ComponentModel.DataAnnotations;

namespace WestWorld.Core.Models.Products;

public class UpdateVariantDto
{
    [Required]
    public string SizeId { get; set; } = string.Empty;

    [Required]
    public string ColorId { get; set; } = string.Empty;

    [Required]
    [Range(0, 10000)]
    public int StockQuantity { get; set; }

    [Required]
    [MaxLength(50)]
    public string Sku { get; set; } = string.Empty;
}