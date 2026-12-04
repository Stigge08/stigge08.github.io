import React, { useState } from 'react';
import { Container, Navbar, Nav } from 'react-bootstrap';
import type { TopNavigationProps } from './Interfaces/interfaces';

const TopNavigation: React.FC<TopNavigationProps> = ({ onSelectComponent }) => {
  const [expanded, setExpanded] = useState(false);

  const selectView = (view: Parameters<TopNavigationProps['onSelectComponent']>[0]) => {
    onSelectComponent(view);
    setExpanded(false);
  };
  return (
    <Navbar
      className="app-navbar"
      bg="dark"
      variant="dark"
      fixed="top"
      expand="lg"
      expanded={expanded}
      onToggle={(nextExpanded) => setExpanded(nextExpanded)}
      style={{ minHeight: '56px' }}
    >
      <Container fluid style={{ maxWidth: '1600px' }}>
        <Navbar.Brand href="#" style={{ fontWeight: 700, letterSpacing: '0.02em' }}>
          Stigge08
        </Navbar.Brand>

        <Navbar.Toggle aria-controls="primary-navigation" />
        <Navbar.Collapse id="primary-navigation">
          <Nav className="me-auto" style={{ gap: '0.3rem' }}>
            <Nav.Link onClick={() => selectView('EditableFundTable')}>EditFunds</Nav.Link>
            <Nav.Link onClick={() => selectView('CombinedFundDashboard')}>
              Combined Dashboard
            </Nav.Link>
            <Nav.Link onClick={() => selectView('PortfolioOverview')}>Portfolio Overview</Nav.Link>
            <Nav.Link onClick={() => selectView('PortfolioPerformance')}>
              Portfolio Performance
            </Nav.Link>
            <Nav.Link onClick={() => selectView('LoanCalculation')}>LoanCalculation</Nav.Link>
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default TopNavigation;
