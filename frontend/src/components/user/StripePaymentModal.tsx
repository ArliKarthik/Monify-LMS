import { useMemo, useState } from "react";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import type { StripeElementsOptions } from "@stripe/stripe-js";

type StripePaymentModalProps = {
  isOpen: boolean;
  clientSecret: string | null;
  title?: string;
  onClose: () => void;
  onSuccess: (paymentIntentId: string) => void;
};

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || "");

const CheckoutForm = ({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: (paymentIntentId: string) => void;
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!stripe || !elements) return;

    setProcessing(true);
    setMessage(null);

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: window.location.href,
      },
      redirect: "if_required",
    });

    if (error) {
      setMessage(error.message || "Payment failed");
      setProcessing(false);
      return;
    }

    if (paymentIntent?.status === "succeeded" || paymentIntent?.status === "processing") {
      setProcessing(false);
      if (paymentIntent?.id) {
        onSuccess(paymentIntent.id);
      } else {
        setMessage("Payment confirmed but missing intent id.");
      }
      return;
    }

    setMessage("Payment not completed. Please try again.");
    setProcessing(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />
      {message && <div className="text-sm text-red-600">{message}</div>}
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          className="px-4 py-2 border rounded hover:bg-gray-50"
          onClick={onClose}
          disabled={processing}
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 bg-green-600 text-white rounded disabled:opacity-50"
          disabled={processing || !stripe}
        >
          {processing ? "Processing..." : "Pay Now"}
        </button>
      </div>
    </form>
  );
};

const StripePaymentModal = ({ isOpen, clientSecret, title, onClose, onSuccess }: StripePaymentModalProps) => {
  const [stripeError, setStripeError] = useState<string | null>(null);

  const options = useMemo<StripeElementsOptions | null>(() => {
    if (!clientSecret) return null;
    return { clientSecret };
  }, [clientSecret]);

  if (!isOpen) return null;

  if (!import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
        <div className="w-full max-w-lg rounded-xl bg-white shadow-lg border border-gray-200">
          <div className="flex items-center justify-between px-5 py-4 border-b">
            <div className="text-lg font-semibold text-gray-900">Stripe Payment</div>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 border rounded hover:bg-gray-50"
            >
              Close
            </button>
          </div>
          <div className="p-5 text-sm text-red-600">
            Missing Stripe publishable key. Set `VITE_STRIPE_PUBLISHABLE_KEY` in `frontend/.env`.
          </div>
        </div>
      </div>
    );
  }

  if (!clientSecret || !options) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
        <div className="w-full max-w-lg rounded-xl bg-white shadow-lg border border-gray-200">
          <div className="flex items-center justify-between px-5 py-4 border-b">
            <div className="text-lg font-semibold text-gray-900">Stripe Payment</div>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 border rounded hover:bg-gray-50"
            >
              Close
            </button>
          </div>
          <div className="p-5 text-sm text-red-600">
            Payment could not be initialized. Please try again.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="w-full max-w-lg rounded-xl bg-white shadow-lg border border-gray-200">
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <div className="text-lg font-semibold text-gray-900">{title || "Stripe Payment"}</div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 border rounded hover:bg-gray-50"
          >
            Close
          </button>
        </div>
        <div className="p-5 space-y-3">
          {stripeError && <div className="text-sm text-red-600">{stripeError}</div>}
          <Elements
            stripe={stripePromise}
            options={options}
            onError={(e) => setStripeError(e.message || "Stripe error")}
          >
            <CheckoutForm onClose={onClose} onSuccess={onSuccess} />
          </Elements>
        </div>
      </div>
    </div>
  );
};

export default StripePaymentModal;
