/**
 * Standard API Response Envelope Utility
 */

function successResponse(res, data = {}, meta = {}, statusCode = 200) {
  const requestId = res.locals?.requestId || meta.request_id || 'req_system';
  return res.status(statusCode).json({
    success: true,
    data,
    meta: {
      request_id: requestId,
      timestamp: new Date().toISOString(),
      ...meta
    }
  });
}

function listResponse(res, data = [], pagination = {}, meta = {}, statusCode = 200) {
  const requestId = res.locals?.requestId || meta.request_id || 'req_system';
  return res.status(statusCode).json({
    success: true,
    data,
    meta: {
      request_id: requestId,
      timestamp: new Date().toISOString(),
      pagination: {
        page: pagination.page || 1,
        limit: pagination.limit || data.length,
        total: pagination.total !== undefined ? pagination.total : data.length,
        total_pages: pagination.total_pages || (pagination.total ? Math.ceil(pagination.total / (pagination.limit || 20)) : 1),
        has_next: pagination.has_next !== undefined ? pagination.has_next : false,
        has_prev: pagination.has_prev !== undefined ? pagination.has_prev : false
      },
      ...meta
    }
  });
}

function errorResponse(res, code = 'INTERNAL_ERROR', message = 'An error occurred', statusCode = 500, details = {}) {
  const requestId = res.locals?.requestId || 'req_system';
  return res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      details,
      request_id: requestId
    }
  });
}

module.exports = {
  successResponse,
  listResponse,
  errorResponse
};
