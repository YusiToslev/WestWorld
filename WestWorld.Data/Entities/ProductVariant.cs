using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace WestWorld.Data.Entities;

public class ProductVariant
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [Required]
    public string ProductId { get; set; } = string.Empty;

    [ForeignKey(nameof(ProductId))]
    public Product Product { get; set; } = null!;

    [Required]
    public string SizeId { get; set; } = string.Empty;

    [ForeignKey(nameof(SizeId))]
    public Size Size { get; set; } = null!;

    [Required]
    public string ColorId { get; set; } = string.Empty;

    [ForeignKey(nameof(ColorId))]
    public Color Color { get; set; } = null!;

    [Required]
    [Range(0, 10000)]
    public int StockQuantity { get; set; }

    [Required]
    [MaxLength(50)]
    public string Sku { get; set; } = string.Empty;
}