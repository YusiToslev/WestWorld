using System.ComponentModel.DataAnnotations;

namespace WestWorld.Core.Models.Products;

public class UpdateProductDto
{
    [Required]
    [MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(2000)]
    public string Description { get; set; } = string.Empty;

    [Required]
    [Range(0.01, 100000.00)]
    public decimal BasePrice { get; set; }

    [Required]
    [MaxLength(500)]
    public string ImageUrl { get; set; } = string.Empty;

    [Required]
    public string CategoryId { get; set; } = string.Empty;
}