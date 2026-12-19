export const sendSuccess = (res, data, statusCode = 200, meta = undefined) => {
  const payload = { success: true, data };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
};

export const sendError = (res, { statusCode = 500, code = 'INTERNAL_ERROR', message = 'Something went wrong', details }) => {
  const error = { code, message };
  if (details !== undefined) {
    error.details = details;
  }
  return res.status(statusCode).json({ success: false, error });
};
