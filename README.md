# Invoice Management Dashboard

A dark-mode frontend portfolio project using HTML, CSS, Vanilla JavaScript and Google Material Symbols Outlined. Open index.html through VS Code Live Server or any static HTTP server. Internet access is needed for the Google icon font.

## Features

- Mobile-first breakpoints: 480, 768, 1024 and 1440 pixels.
- CSS Grid workspace, responsive metric cards and detail layout; Flexbox controls and invoice list.
- Search, multiple status filters, maximum amount slider, sorting and reset.
- Dynamic totals across all loaded invoices, independent of filters.
- Select invoices, create/edit/delete records, mark as paid and simulate reminders.
- Filtered CSV export; browser print dialog supports saving selected invoice as PDF.
- Local Storage for demo records, native dialogs and form validation.

## Source data decisions

The six supplied historical invoice records retain their recorded amounts and statuses (not recalculated against today's date). Their sum is $94,500, not the original $84,500 aggregate. Paid: $59,390; pending: $31,150; overdue: $3,960. The unsupported month-on-month comparison was removed. The first invoice's line items total $12,500 before 10% tax and $13,750 after tax, while its recorded amount is $12,500. Both values are displayed with an explicit warning; analytics use the recorded amount. Other invoices have no supplied line items or emails, so those details are not invented.

All records, emails, reminders and payments are demo data/actions only. No backend or authentication is included. Do not enter real confidential customer data. To restore original records, clear this site's Local Storage key `invoice-dashboard-demo-v1` and reload.
