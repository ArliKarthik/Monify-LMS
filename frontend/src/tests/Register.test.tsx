import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, test, expect, vi } from 'vitest';
import { RegisterModal } from '../components/auth/Register';

const setup = (props = {}) => {
  const defaultProps = {
    isOpen: true,
    onClose: vi.fn(),
    onSwitchToLogin: vi.fn(),
    ...props,
  };

  render(<RegisterModal {...defaultProps} />);
  return defaultProps;
};

describe('RegisterModal', () => {

  test('renders register modal when open', () => {
    setup();
    expect(
      screen.getByText('Create Your Account')
    ).toBeInTheDocument();
  });

  test('does not render modal when closed', () => {
    render(
      <RegisterModal
        isOpen={false}
        onClose={vi.fn()}
        onSwitchToLogin={vi.fn()}
      />
    );

    expect(
      screen.queryByText('Create Your Account')
    ).not.toBeInTheDocument();
  });

  test('shows validation errors when submitting empty form', async () => {
    setup();
    const user = userEvent.setup();

    await user.click(screen.getByText('Register'));

    expect(screen.getByText('Full name is required')).toBeInTheDocument();
    expect(screen.getByText('Phone number is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(
      screen.getByText('Please confirm your password')
    ).toBeInTheDocument();
  });

  test('allows only digits and max 10 digits for phone number', async () => {
    setup();
    const user = userEvent.setup();

    const phoneInput = screen.getByPlaceholderText(
      'Enter 10-digit phone number'
    );

    await user.type(phoneInput, 'abcd9876543210');

    expect(phoneInput).toHaveValue('9876543210');
  });

  test('shows error when passwords do not match', async () => {
    setup();
    const user = userEvent.setup();

    await user.type(
      screen.getByPlaceholderText('Enter your full name'),
      'Test User'
    );
    await user.type(
      screen.getByPlaceholderText('Enter 10-digit phone number'),
      '9876543210'
    );
    await user.type(
      screen.getByPlaceholderText('Create a password'),
      'password123'
    );
    await user.type(
      screen.getByPlaceholderText('Confirm your password'),
      'password456'
    );

    await user.click(screen.getByText('Register'));

    expect(
      screen.getByText('Passwords do not match')
    ).toBeInTheDocument();
  });

  test('shows success screen on valid registration', async () => {
    setup();
    const user = userEvent.setup();

    await user.type(
      screen.getByPlaceholderText('Enter your full name'),
      'Test User'
    );
    await user.type(
      screen.getByPlaceholderText('Enter 10-digit phone number'),
      '9876543210'
    );
    await user.type(
      screen.getByPlaceholderText('Create a password'),
      'password123'
    );
    await user.type(
      screen.getByPlaceholderText('Confirm your password'),
      'password123'
    );

    await user.click(screen.getByText('Register'));

    expect(
      screen.getByText('Registration Successful!')
    ).toBeInTheDocument();
  });

  test('closes modal on Escape key press', () => {
    const onClose = vi.fn();
    setup({ onClose });

    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape' })
    );

    expect(onClose).toHaveBeenCalled();
  });

  test('switches to login when Login button is clicked', async () => {
    const onClose = vi.fn();
    const onSwitchToLogin = vi.fn();

    setup({ onClose, onSwitchToLogin });
    const user = userEvent.setup();

    await user.click(screen.getByText('Login'));

    expect(onClose).toHaveBeenCalled();
    expect(onSwitchToLogin).toHaveBeenCalled();
  });

});
