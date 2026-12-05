import React, { useState } from 'react';
import { Container, Navbar, Nav } from 'react-bootstrap';
import {
  FiBriefcase,
  FiDollarSign,
  FiDownload,
  FiGrid,
  FiMenu,
  FiTrendingUp,
  FiUpload,
  FiX,
} from 'react-icons/fi';
import type { ComponentKey, TopNavigationProps } from '../Components/Interfaces/interfaces';

const navigationItems: {
  key: ComponentKey;
  label: string;
  icon: React.ReactNode;
}[] = [
  { key: 'CombinedFundDashboard', label: 'Dashboard', icon: <FiGrid /> },
  { key: 'PortfolioOverview', label: 'Portfolio', icon: <FiBriefcase /> },
  { key: 'PortfolioPerformance', label: 'Performance', icon: <FiTrendingUp /> },
  { key: 'LoanCalculation', label: 'Loan calculator', icon: <FiDollarSign /> },
];

const TopNavigation: React.FC<TopNavigationProps> = ({
  activeComponent,
  hasJsonChanges,
  onSelectComponent,
  onUploadData,
  onExportData,
}) => {
  const [expanded, setExpanded] = useState(false);

  const selectView = (view: ComponentKey) => {
    onSelectComponent(view);
    setExpanded(false);
  };

  return (
    <Navbar
      className="app-navbar"
      fixed="top"
      expand="xl"
      expanded={expanded}
      onToggle={(nextExpanded) => setExpanded(nextExpanded)}
    >
      <Container fluid className="app-navbar-container">
        <Navbar.Brand as="div" className="app-navbar-brand">
          <span className="app-navbar-brand-mark" aria-hidden="true">
            S
          </span>
          <span>Stigge08</span>
        </Navbar.Brand>

        <Navbar.Toggle
          aria-controls="primary-navigation"
          aria-expanded={expanded}
          aria-label="Toggle navigation"
        >
          {expanded ? <FiX aria-hidden="true" /> : <FiMenu aria-hidden="true" />}
        </Navbar.Toggle>
        <Navbar.Collapse id="primary-navigation" className="app-navbar-collapse">
          <Nav className="app-nav-links" aria-label="Main navigation">
            {navigationItems.map(({ key, label, icon }) => (
              <Nav.Link
                as="button"
                type="button"
                key={key}
                active={activeComponent === key}
                aria-current={activeComponent === key ? 'page' : undefined}
                onClick={() => selectView(key)}
              >
                <span className="app-nav-icon" aria-hidden="true">
                  {icon}
                </span>
                {label}
              </Nav.Link>
            ))}
          </Nav>
          {hasJsonChanges && (
            <button
              type="button"
              className="app-export-button"
              onClick={() => {
                onExportData();
                setExpanded(false);
              }}
            >
              <FiDownload aria-hidden="true" />
              <span>Export JSON</span>
            </button>
          )}
          <button
            type="button"
            className="app-upload-button"
            onClick={() => {
              onUploadData();
              setExpanded(false);
            }}
          >
            <FiUpload aria-hidden="true" />
            <span>Upload data</span>
          </button>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default TopNavigation;
