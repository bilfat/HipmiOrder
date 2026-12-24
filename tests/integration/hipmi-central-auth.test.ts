import { describe, expect, it } from 'vitest';
import { mapHipmiCentralRole } from '@/server/auth/hipmi-central';

describe('HIPMI Central role mapping', () => {
  it('maps top management (ketum, waketum, sekjen, sekum, bendum) and kabid medkom to SUPER_ADMIN', () => {
    for (const base_role of ['ketum', 'waketum', 'sekjen', 'sekum', 'bendum']) {
      expect(mapHipmiCentralRole([{ base_role, status: 'active' }])).toBe('SUPER_ADMIN');
    }

    expect(
      mapHipmiCentralRole([
        {
          base_role: 'kabid',
          field_id: '21000000-0000-4000-8000-000000000002',
          fields: { code: 'B-02', name: 'Bidang 2: Media Komunikasi' },
          status: 'active',
        },
      ])
    ).toBe('SUPER_ADMIN');
  });

  it('maps kakom/staff Medkraf (K-03) to ADMIN_MEKRAF and kakom/staff Medkom (K-04) to ADMIN_BC', () => {
    expect(
      mapHipmiCentralRole([
        {
          base_role: 'kakom',
          compartment_id: '22000000-0000-4000-8000-000000000003',
          compartments: { code: 'K-03', name: 'Kompartemen Media Kreatif' },
          status: 'active',
        },
      ])
    ).toBe('ADMIN_MEKRAF');

    expect(
      mapHipmiCentralRole([
        {
          base_role: 'staff',
          compartments: { code: 'K-03', name: 'Kompartemen Media Kreatif' },
          status: 'active',
        },
      ])
    ).toBe('ADMIN_MEKRAF');

    expect(
      mapHipmiCentralRole([
        {
          base_role: 'kakom',
          compartment_id: '22000000-0000-4000-8000-000000000004',
          compartments: { code: 'K-04', name: 'Kompartemen Media Komunikasi' },
          status: 'active',
        },
      ])
    ).toBe('ADMIN_BC');

    expect(
      mapHipmiCentralRole([
        {
          base_role: 'staff',
          compartments: { code: 'K-04', name: 'Kompartemen Media Komunikasi' },
          status: 'active',
        },
      ])
    ).toBe('ADMIN_BC');
  });

  it('rejects non-eligible roles, ended assignments, and other compartments/fields', () => {
    expect(mapHipmiCentralRole([{ base_role: 'kader', status: 'active' }])).toBeNull();
    expect(mapHipmiCentralRole([{ base_role: 'mahasiswa', status: 'active' }])).toBeNull();
    expect(
      mapHipmiCentralRole([
        {
          base_role: 'kabid',
          field_id: '21000000-0000-4000-8000-000000000001',
          fields: { code: 'B-01', name: 'Bidang 1' },
          status: 'active',
        },
      ])
    ).toBeNull();
    expect(
      mapHipmiCentralRole([
        {
          base_role: 'staff',
          compartment_id: '22000000-0000-4000-8000-000000000001',
          compartments: { code: 'K-01', name: 'PSDM' },
          status: 'active',
        },
      ])
    ).toBeNull();
    expect(
      mapHipmiCentralRole([
        {
          base_role: 'ketum',
          status: 'ended',
        },
      ])
    ).toBeNull();
  });
});
