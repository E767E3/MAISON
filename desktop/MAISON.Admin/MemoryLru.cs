namespace Maison.Admin;

// Korlátozott, kizárólag memóriában élő gyorsítótár. Képfájlt nem írunk a lemezre.
public sealed class MemoryLru<T> where T : class
{
    private sealed record Entry(string Key, T Value, long Cost, DateTimeOffset Expires);
    private readonly Dictionary<string, LinkedListNode<Entry>> lookup = new();
    private readonly LinkedList<Entry> order = new();
    private readonly object gate = new();
    private readonly int maxEntries;
    private readonly long maxCost;
    private readonly TimeSpan lifetime;
    private readonly Func<DateTimeOffset> clock;
    private long cost;
    public MemoryLru(int maxEntries, long maxCost, TimeSpan lifetime, Func<DateTimeOffset>? clock = null)
    {
        this.maxEntries = maxEntries;
        this.maxCost = maxCost;
        this.lifetime = lifetime;
        this.clock = clock ?? (() => DateTimeOffset.UtcNow);
    }
    public bool TryGet(string key, out T? value)
    {
        lock (gate)
        {
            value = null;
            if (!lookup.TryGetValue(key, out var node)) return false;
            if (node.Value.Expires <= clock()) { Remove(node); return false; }
            order.Remove(node); order.AddLast(node);
            value = node.Value.Value;
            return true;
        }
    }
    public void Put(string key, T value, long itemCost)
    {
        lock (gate)
        {
            if (lookup.TryGetValue(key, out var existing)) Remove(existing);
            if (itemCost < 0 || itemCost > maxCost) return;
            var node = order.AddLast(new Entry(key, value, itemCost, clock() + lifetime));
            lookup[key] = node; cost += itemCost;
            while (order.Count > maxEntries || cost > maxCost) Remove(order.First!);
        }
    }
    private void Remove(LinkedListNode<Entry> node)
    {
        lookup.Remove(node.Value.Key); order.Remove(node); cost -= node.Value.Cost;
    }
    public void Clear() { lock (gate) { lookup.Clear(); order.Clear(); cost = 0; } }
}
