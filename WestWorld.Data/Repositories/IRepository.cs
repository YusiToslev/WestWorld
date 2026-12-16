namespace WestWorld.Data.Repositories;

public interface IRepository<T> where T : class
{
    IQueryable<T> All();
    IQueryable<T> AllReadOnly();
    Task<T?> GetByIdAsync(string id);
    Task AddAsync(T entity);
    Task AddRangeAsync(IEnumerable<T> entities);
    void Update(T entity);
    void Delete(T entity);
    void DeleteRange(IEnumerable<T> entities);
    Task<int> SaveChangesAsync();
}