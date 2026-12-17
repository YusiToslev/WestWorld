using WestWorld.Core.Models.Common;
using WestWorld.Core.Models.Orders;

namespace WestWorld.Core.Services.Interfaces;

public interface IOrderService
{
    Task<OrderDetailDto> PlaceOrderAsync(string userId, CreateOrderDto dto);
    Task<IEnumerable<OrderSummaryDto>> GetMyOrdersAsync(string userId);
    Task<OrderDetailDto> GetOrderByIdAsync(string orderId, string currentUserId, bool isStaffOrAdmin);
    Task<OrderDetailDto> CancelMyOrderAsync(string orderId, string userId);

    Task<PagedResultDto<OrderSummaryDto>> GetAllOrdersAsync(OrderFilterDto filter);
    Task<OrderDetailDto> UpdateOrderStatusAsync(string orderId, UpdateOrderStatusDto dto);
    Task DeleteOrderAsync(string orderId);
}