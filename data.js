// Original historical invoice records. Amounts are stored in integer cents.
const seedInvoices = [
  {
    id: 'INV-2024-001',
    client: 'Acme Corporation',
    email: 'contact@acme.com',
    issue: '2024-12-01',
    due: '2024-12-15',
    status: 'paid',
    amount: 1250000,
    taxRate: 10,
    items: [
      { description: 'Professional Services - Consultation', quantity: 8, unit: 15000 },
      { description: 'Software License - Annual', quantity: 1, unit: 1000000 },
      { description: 'Support & Maintenance', quantity: 1, unit: 130000 }
    ]
  },
  { id: 'INV-2024-002', client: 'TechHub Industries', issue: '2024-12-05', due: '2024-12-20', status: 'pending', amount: 875000 },
  { id: 'INV-2024-003', client: 'Global Solutions Ltd', issue: '2024-11-28', due: '2024-12-10', status: 'overdue', amount: 396000 },
  { id: 'INV-2024-004', client: 'Prime Resources', issue: '2024-11-30', due: '2024-12-13', status: 'paid', amount: 1589000 },
  { id: 'INV-2024-005', client: 'NextGen Consulting', issue: '2024-12-08', due: '2024-12-22', status: 'pending', amount: 2240000 },
  { id: 'INV-2024-006', client: 'Digital Innovations', issue: '2024-12-10', due: '2024-12-25', status: 'paid', amount: 3100000 }
];
