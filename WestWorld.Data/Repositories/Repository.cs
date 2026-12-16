using Microsoft.EntityFrameworkCore;

namespace WestWorld.Data.Repositories;

public class Repository<T> : IRepository<T> where T : class
{
    private readonly WestWorldDbContext _context;
    private readonly DbSet<T> _dbSet;

    public Repository(WestWorldDbContext context)
    {
        _context = context;
        _dbSet = context.Set<T>();
    }

    public IQueryable<T> All() => _dbSet;

    public IQueryable<T> AllReadOnly() => _dbSet.AsNoTracking();

    public async Task<T?> GetByIdAsync(string id) => await _dbSet.FindAsync(id);

    public async Task AddAsync(T entity) => await _dbSet.AddAsync(entity);

    public async Task AddRangeAsync(IEnumerable<T> entities) => await _dbSet.AddRangeAsync(entities);

    public void Update(T entity) => _dbSet.Update(entity);

    public void Delete(T entity) => _dbSet.Remove(entity);

    public void DeleteRange(IEnumerable<T> entities) => _dbSet.RemoveRange(entities);

    public async Task<int> SaveChangesAsync() => await _context.SaveChangesAsync();
}