namespace WestWorld.Core.Models.Orders;

public class OrderFilterDto
{
    public string? Status { get; set; }
    public string? CustomerEmail { get; set; }
    public DateTime? FromDate { get; set; }
    public DateTime? ToDate { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 15;
}