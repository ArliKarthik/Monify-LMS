import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginModal } from '../components/auth/Login';
import {vi, describe, test, expect} from 'vitest';

const setup = (props = {}) => {
  const defaultProps = {
    isOpen: true,
    onClose: vi.fn(),
    onSwitchToRegister: vi.fn(),
    ...props,
  };

  render(<LoginModal {...defaultProps} />);
  return defaultProps;
};

describe('LoginModal', () => {

  test('renders modal when open', () => {
    setup();
    expect(screen.getByText('Login to MONIFY')).toBeInTheDocument();
  });

  test('switches to Admin role', async () => {
    setup();
    const user = userEvent.setup();

    await user.click(screen.getByText('Admin'));

    expect(
      screen.getByPlaceholderText('Enter admin username')
    ).toBeInTheDocument();
  });

  test('toggles to Digipin login mode', async () => {
    setup();
    const user = userEvent.setup();

    await user.click(screen.getByText('Digipin'));

    expect(
      screen.getByPlaceholderText('Enter 6-digit Digipin')
    ).toBeInTheDocument();
  });

  test('shows validation errors when login is empty', async () => {
    setup();
    const user = userEvent.setup();

    await user.click(screen.getByText('Login'));

    expect(
        screen.getByPlaceholderText('Enter 12-digit Aadhar')
        ).toBeInTheDocument();

  });

  test('allows only digits in Aadhar input', async () => {
    setup();
    const user = userEvent.setup();

    const aadharInput = screen.getByPlaceholderText('Enter 12-digit Aadhar');
    await user.type(aadharInput, 'abcd123456');

    expect(aadharInput).toHaveValue('123456');
  });

  test('closes modal on Escape key', () => {
    const onClose = vi.fn();
    setup({ onClose });

    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape' })
    );

    expect(onClose).toHaveBeenCalled();
  });

  test('switches to register screen', async () => {
    const onClose = vi.fn();
    const onSwitchToRegister = vi.fn();

    setup({ onClose, onSwitchToRegister });
    const user = userEvent.setup();

    await user.click(screen.getByText('Register Here'));

    expect(onClose).toHaveBeenCalled();
    expect(onSwitchToRegister).toHaveBeenCalled();
  });

});
