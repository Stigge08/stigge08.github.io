import { useEffect, useState } from 'react';
import type { FC, FormEvent } from 'react';
import { Button, Form, Modal } from 'react-bootstrap';
import type { interFaceFundData } from '../types/interfaces';
import { calculateFundUnitsThroughDate } from '../calculations/portfolioCalculations';

interface AddFundTransactionModalProps {
  show: boolean;
  fundNames: string[];
  fundData: interFaceFundData[];
  initialFundName?: string;
  isNewFundTransaction?: boolean;
  onClose: () => void;
  onAdd: (transaction: interFaceFundData) => void;
}

const getTodayDate = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
};

const AddFundTransactionModal: FC<AddFundTransactionModalProps> = ({
  show,
  fundNames,
  fundData,
  initialFundName,
  isNewFundTransaction = false,
  onClose,
  onAdd,
}) => {
  const [fundName, setFundName] = useState('');
  const [date, setDate] = useState(getTodayDate);
  const [type, setType] = useState<interFaceFundData['type']>('buy');
  const [quantity, setQuantity] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!show) return;
    setFundName(
      initialFundName && fundNames.includes(initialFundName)
        ? initialFundName
        : (fundNames[0] ?? ''),
    );
    setDate(getTodayDate());
    setType('buy');
    setQuantity('');
    setUnitPrice('');
    setAmount('');
    setNote('');
    setError('');
  }, [show, fundNames, initialFundName]);

  const addTransaction = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedQuantity = Number(quantity);
    const parsedUnitPrice = Number(unitPrice);
    const parsedAmount = amount.trim() ? Number(amount) : undefined;

    if (!fundNames.includes(fundName)) {
      setError('Select a fund.');
      return;
    }

    if (!date) {
      setError('Select a transaction date.');
      return;
    }

    if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      setError('Quantity must be greater than zero.');
      return;
    }

    if (!Number.isFinite(parsedUnitPrice) || parsedUnitPrice <= 0) {
      setError('Unit price must be greater than zero.');
      return;
    }

    if (parsedAmount !== undefined && (!Number.isFinite(parsedAmount) || parsedAmount < 0)) {
      setError('Amount must be zero or greater.');
      return;
    }

    if (type === 'sell') {
      const availableUnits = calculateFundUnitsThroughDate(fundData, fundName, date);
      if (parsedQuantity > availableUnits) {
        setError(
          `Only ${availableUnits.toLocaleString(undefined, { maximumFractionDigits: 4 })} units are available on this date.`,
        );
        return;
      }
    }

    onAdd({
      fundName,
      date,
      type,
      quantity: parsedQuantity,
      unitPrice: parsedUnitPrice,
      ...(parsedAmount !== undefined ? { amount: parsedAmount } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
    });
    onClose();
  };

  return (
    <Modal show={show} onHide={onClose} centered>
      <Form onSubmit={addTransaction}>
        <Modal.Header closeButton>
          <Modal.Title>Add a fund transaction</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {isNewFundTransaction && (
            <p className="text-body-secondary small">
              Optional: add the new fund&apos;s first transaction now, or cancel and do it later.
            </p>
          )}
          <Form.Group className="mb-3" controlId="transaction-fund">
            <Form.Label>Fund</Form.Label>
            <Form.Select
              required
              value={fundName}
              onChange={(event) => setFundName(event.target.value)}
            >
              {fundNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Form.Select>
          </Form.Group>
          <div className="row g-3 mb-3">
            <Form.Group className="col-sm-6" controlId="transaction-date">
              <Form.Label>Date</Form.Label>
              <Form.Control
                required
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </Form.Group>
            <Form.Group className="col-sm-6" controlId="transaction-type">
              <Form.Label>Transaction type</Form.Label>
              <Form.Select
                value={type}
                onChange={(event) => {
                  const value = event.target.value;
                  if (value === 'buy' || value === 'sell' || value === 'holding') {
                    setType(value);
                  }
                }}
              >
                <option value="buy">Buy</option>
                <option value="sell">Sell</option>
                <option value="holding">Holding snapshot</option>
              </Form.Select>
            </Form.Group>
          </div>
          <div className="row g-3 mb-3">
            <Form.Group className="col-sm-6" controlId="transaction-quantity">
              <Form.Label>Quantity</Form.Label>
              <Form.Control
                required
                type="number"
                min="0.00000001"
                step="any"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
              />
            </Form.Group>
            <Form.Group className="col-sm-6" controlId="transaction-unit-price">
              <Form.Label>Unit price</Form.Label>
              <Form.Control
                required
                type="number"
                min="0.00000001"
                step="any"
                value={unitPrice}
                onChange={(event) => setUnitPrice(event.target.value)}
              />
            </Form.Group>
          </div>
          <Form.Group className="mb-3" controlId="transaction-amount">
            <Form.Label>Amount (optional)</Form.Label>
            <Form.Control
              type="number"
              min="0"
              step="any"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </Form.Group>
          <Form.Group className="mb-3" controlId="transaction-note">
            <Form.Label>Note (optional)</Form.Label>
            <Form.Control
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={500}
            />
          </Form.Group>
          {type === 'holding' && (
            <p className="text-body-secondary small mb-0">
              A holding snapshot sets the reported quantity and price. Use Buy to record an initial
              purchase and its cost basis.
            </p>
          )}
          {error && (
            <div className="text-danger mt-3" role="alert">
              {error}
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={fundNames.length === 0}>
            Add transaction
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

export default AddFundTransactionModal;
