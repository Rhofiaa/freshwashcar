import PaymentButton from '../components/paymentButton';

function ReservationPage() {
  const order = {
    order_id: 'ORDER-001',
    gross_amount: 50000,
    items: [{ id: 'SVC1', price: 50000, quantity: 1, name: 'Cuci Mobil' }],
    user_id: 1,
    first_name: 'Budi',
    callback_url: 'http://localhost:5175/payment-result' // optional
  };

  return (
    <div>
      {/* info order */}
      <PaymentButton order={order} />
    </div>
  );
}
export default ReservationPage;