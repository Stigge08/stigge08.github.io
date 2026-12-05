import React from 'react';
import { Modal, Button } from 'react-bootstrap';
import type { JsonExampleModalProps } from '../Interfaces/interfaces';

const JsonExampleModal: React.FC<JsonExampleModalProps> = ({ show, onClose }) => {
  return (
    <Modal show={show} onHide={onClose} size="lg" scrollable>
      <Modal.Header closeButton>
        <Modal.Title>JSON Example</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <pre>{`{
  "loan": {
    "name": "Muenchener Hypothekenbank",
    "startDate": "2025-11-30",
    "amount": 226000,
    "interestRate": 3.73,
    "termInYears": 10,
    "monthlyPayment": 928.48,
    "extraPayments": [
      { "year": 2, "month": 3, "amount": 2000 },
      { "year": 2, "month": 7, "amount": 3000 }
    ]
  },
  "funds": [
    {
      "name": "Nordea Optima",
      "annualFundCostPercent": 1.09,
      "taxRate": 0.3,
      "transactions": [
        {
          "date": "2023-03-22",
          "type": "buy",
          "amount": 2800000,
          "quantity": 2375.56,
          "unitPrice": 1178.67
        }
      ]
    }
  ]
}`}</pre>
        <a
          href="https://onlinejsonformatter.com/json-beautifier"
          target="_blank"
          rel="noopener noreferrer"
        >
          onlinejsonformatter
        </a>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default JsonExampleModal;
