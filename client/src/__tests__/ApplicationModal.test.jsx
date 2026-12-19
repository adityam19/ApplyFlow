import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApplicationModal } from '../components/ApplicationModal.jsx';

describe('ApplicationModal', () => {
  it('shows validation errors for missing required fields and unsafe URLs', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<ApplicationModal open onClose={vi.fn()} onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/Job Posting URL/i), 'javascript:alert(1)');
    await user.click(screen.getByRole('button', { name: /Add Application/i }));

    expect(screen.getByText('Company name is required.')).toBeInTheDocument();
    expect(screen.getByText('Position title is required.')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid http:// or https:// URL.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits clean trimmed payload when valid', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue({});
    const onClose = vi.fn();

    render(<ApplicationModal open onClose={onClose} onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/Company/i), '  Frigga Cloud Labs  ');
    await user.type(screen.getByLabelText(/Position/i), 'Software Developer Intern');
    await user.selectOptions(screen.getByLabelText(/Status/i), 'Assessment');
    await user.click(screen.getByRole('button', { name: /Add Application/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          company: 'Frigga Cloud Labs',
          position: 'Software Developer Intern',
          status: 'Assessment',
        })
      );
      expect(onClose).toHaveBeenCalled();
    });
  });
});
