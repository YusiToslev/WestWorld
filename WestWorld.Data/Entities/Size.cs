using System.ComponentModel.DataAnnotations;

namespace WestWorld.Data.Entities;

public class Size
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [Required]
    [MaxLength(20)]
    public string Name { get; set; } = string.Empty;
}