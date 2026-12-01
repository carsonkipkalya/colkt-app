use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

static COUNTER: AtomicU64 = AtomicU64::new(0);

/// Generates an opaque, locally unique identifier.
///
/// The identifier is not a UUID: Colkt does not need global uniqueness, and
/// avoiding a new dependency keeps the runtime footprint small. A nanosecond
/// timestamp, the process id, and a per-process counter are combined so IDs
/// created in the same database remain distinct across restarts.
pub fn new_id(prefix: &str) -> String {
    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_nanos())
        .unwrap_or(0);
    let sequence = COUNTER.fetch_add(1, Ordering::Relaxed);
    format!("{prefix}_{nanos:x}{:x}{sequence:x}", std::process::id())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashSet;

    #[test]
    fn generated_ids_use_the_requested_prefix_and_stay_unique() {
        let ids: HashSet<String> = (0..1_000).map(|_| new_id("med")).collect();
        assert_eq!(ids.len(), 1_000);
        assert!(ids.iter().all(|id| id.starts_with("med_")));
    }
}
