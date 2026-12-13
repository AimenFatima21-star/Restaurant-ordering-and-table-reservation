# Reservations and Kitchen Module (Fatima Bashir)

## API
| Method | Endpoint | Use | Role |
|---|---|---|---|
| POST | /api/reservations | Book a table | customer |
| GET | /api/reservations | List reservations | customer, admin |
| PUT | /api/reservations/:id | Update booking | customer (own) |
| PUT | /api/reservations/:id/cancel | Cancel booking | owner, admin |
| GET | /api/tables/available | Free tables | logged in |
| GET | /api/orders | Kitchen order list | kitchen, waiter, admin |
| PATCH | /api/orders/:id/status | New > Preparing > Ready | kitchen |

## Rules
- A booking lasts 90 minutes; last booking is at 22:00.
- Overlapping bookings for a table are rejected with 409.
- The kitchen screen refreshes every 5 seconds (polling).