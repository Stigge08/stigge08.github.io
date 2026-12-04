import React from 'react';
import { Modal, Button } from 'react-bootstrap';
import type { JsonExampleModalProps } from './Interfaces/interfaces';

const JsonExampleModal: React.FC<JsonExampleModalProps> = ({ show, onClose }) => {
  return (
    <Modal show={show} onHide={onClose} size="lg" scrollable>
      <Modal.Header closeButton>
        <Modal.Title>JSON Example</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <pre>{`{
  "settings": {
    "defaultTaxRate": 0.30,
    "funds": {
      "Nordea Optima": {
        "annualFundCostPercent": 1.09,
        "taxRate": 0.30
      }
    }
  },
  "transactions": [
    {
      "date": "2024-06-01",
      "type": "holding",
      "quantity": 50,
      "unitPrice": 20,
      "note": "Initial investment",
      "fundName": "Nordea Optima"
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
