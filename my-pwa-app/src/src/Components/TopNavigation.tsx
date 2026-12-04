import React from 'react';
import { Container, Navbar, Nav } from 'react-bootstrap';
import type { TopNavigationProps } from './Interfaces/interfaces';

const TopNavigation: React.FC<TopNavigationProps> = ({ onSelectComponent }) => {
  return (
    <Navbar bg="dark" variant="dark" fixed="top" style={{ minHeight: '56px' }}>
      <Container fluid style={{ maxWidth: '1600px' }}>
        <Navbar.Brand href="#" style={{ fontWeight: 700, letterSpacing: '0.02em' }}>
          Stigge08
        </Navbar.Brand>

        <Nav className="me-auto" style={{ gap: '0.3rem' }}>
          <Nav.Link onClick={() => onSelectComponent('EditableFundTable')}>EditFunds</Nav.Link>
          <Nav.Link onClick={() => onSelectComponent('CombinedFundDashboard')}>
            Combined Dashboard
          </Nav.Link>
          <Nav.Link onClick={() => onSelectComponent('PortfolioOverview')}>
            Portfolio Overview
          </Nav.Link>
          <Nav.Link onClick={() => onSelectComponent('PortfolioPerformance')}>
            Portfolio Performance
          </Nav.Link>
          <Nav.Link onClick={() => onSelectComponent('FundGraph')}>FundGraph</Nav.Link>
          <Nav.Link onClick={() => onSelectComponent('LoanCalculation')}>LoanCalculation</Nav.Link>
        </Nav>
      </Container>
    </Navbar>
  );
};

export default TopNavigation;
