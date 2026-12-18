import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(import.meta.dirname, '../..');

describe('supabase SQL migration contracts', () => {
  it('defines all 8 tables with RLS enabled, NIM on both orders, no tracking/upload columns, and BC slot lock', () => {
    const sql = fs.readFileSync(
      path.join(ROOT, 'supabase/migrations/202612180001_init_schema.sql'),
      'utf8'
    );

    const tables = [
      'master_kompartemen',
      'users',
      'design_orders',
      'bc_orders',
      'activity_log',
      'settings',
      'rate_limits',
      'idempotency_keys',
    ];

    for (const table of tables) {
      expect(sql).toMatch(new RegExp(`create table\\s+${table}\\b`, 'i'));
      expect(sql).toMatch(new RegExp(`alter table\\s+${table}\\s+enable row level security`, 'i'));
    }

    expect(sql).not.toMatch(/to\s+anon\b/i);
    expect(sql).not.toMatch(/tracking_code_hash/i);
    expect(sql).not.toMatch(/referensi_object_key/i);
    expect(sql).toMatch(/nim\s+varchar\(25\)\s+not null/i);
    expect(sql).toMatch(/bc_orders_unique_final_slot/i);
    expect(sql).toMatch(/where\s+status\s+in\s*\(\s*'ACC'\s*,\s*'Reschedule'\s*,\s*'Published'\s*\)/i);
  });

  it('defines atomic RPCs with FOR UPDATE locks and SLOT_CONFLICT mapping', () => {
    const sql = fs.readFileSync(
      path.join(ROOT, 'supabase/migrations/202612180002_rpcs.sql'),
      'utf8'
    );

    const rpcs = [
      'rpc_update_design_order',
      'rpc_decide_bc_order',
      'rpc_manage_admin_user',
      'rpc_check_rate_limit',
    ];

    for (const rpc of rpcs) {
      expect(sql).toMatch(new RegExp(`create or replace function\\s+public\\.${rpc}\\b`, 'i'));
    }

    expect(sql).toMatch(/for update/i);
    expect(sql).toMatch(/VERSION_CONFLICT/);
    expect(sql).toMatch(/SLOT_CONFLICT/);
    expect(sql).toMatch(/unique_violation/i);
  });

  it('idempotently seeds all 10 initial kompartemen', () => {
    const sql = fs.readFileSync(
      path.join(ROOT, 'supabase/migrations/202612180003_seed_master.sql'),
      'utf8'
    );

    const compartments = [
      'PSDM',
      'Adkeska',
      'Medkraf',
      'Medkom',
      'Relation',
      'Partnership',
      'Pengmas',
      'BUMH',
      'Pengbis',
      'Kompetisi',
    ];

    for (const name of compartments) {
      expect(sql).toContain(`'${name}'`);
    }
    expect(sql).toMatch(/on conflict/i);
  });

  it('updates public broadcast RPC to hide past-day orders and sets page size to 50', () => {
    const sql = fs.readFileSync(
      path.join(ROOT, 'supabase/migrations/202612180005_bc_cutoff_and_page_size.sql'),
      'utf8'
    );
    expect(sql).toMatch(/rpc_list_public_broadcast/i);
    expect(sql).toMatch(/coalesce\(b\.tanggal_final,\s*b\.tanggal_request\)\s*>=\s*p_wib_today/i);
    expect(sql).toMatch(/p_limit\s+integer\s+default\s+50/i);
  });
});
