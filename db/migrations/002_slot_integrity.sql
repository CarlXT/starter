CREATE UNIQUE INDEX holds_one_open_per_slot
ON holds (slot_id)
WHERE status IN ('active', 'confirmed');

CREATE UNIQUE INDEX bookings_one_per_slot
ON bookings (slot_id);

CREATE UNIQUE INDEX bookings_one_per_hold
ON bookings (hold_id);
