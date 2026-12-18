export const DESIGN_TOKENS = {
  brand: '#461923',
  brandDeep: '#321018',
  brandSoft: '#F0E5E7',
  gold: '#B89A65',
  background: '#F7F4EF',
  surface: '#FFFDF9',
  surfaceRaised: '#FFFFFF',
  surfaceMuted: '#F2EDE7',
  border: '#E6DFD6',
  borderStrong: '#D1C5BD',
  text: '#292524',
  muted: '#635B56',
  focus: '#8F4657',
} as const;

export const STATUS_PALETTE = {
  Pending: { bg: '#FFF1CE', text: '#81520D', label: 'Pending' },
  'On Progress': { bg: '#E5EFFC', text: '#234F90', label: 'On Progress' },
  Selesai: { bg: '#E7F4E9', text: '#22673B', label: 'Selesai' },
  Review: { bg: '#FFF1CE', text: '#81520D', label: 'Menunggu Review' },
  ACC: { bg: '#E7F4E9', text: '#22673B', label: 'ACC · Boleh Kirim' },
  Reschedule: { bg: '#FBEAD6', text: '#884914', label: 'ACC · Jadwal Disesuaikan' },
  Published: { bg: '#E7F4E9', text: '#22673B', label: 'ACC · Selesai' },
  Rejected: { bg: '#FCE7E7', text: '#9B292B', label: 'Ditolak' },
  Urgent: { bg: '#FCE7E7', text: '#9B292B', label: 'Urgent' },
  Nonaktif: { bg: '#EEEAE6', text: '#625C56', label: 'Nonaktif' },
} as const;
