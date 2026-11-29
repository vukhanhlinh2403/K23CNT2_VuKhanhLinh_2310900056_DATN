export const swaggerDocument = {
    openapi: '3.0.3',

    info: {
        title: 'PicklePro API',
        version: '1.0.0',
        description: 'REST API quản lý kinh doanh dịch vụ cho thuê sân Pickleball'
    },

    servers: [
        {
            url: 'http://localhost:5000',
            description: 'Local'
        },
        {
            url: 'http://localhost:3011',
            description: 'Local port 3011'
        }
    ],

    components: {
        securitySchemes: {
            BearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT'
            }
        },

        schemas: {
            ApiResponse: {
                type: 'object',
                properties: {
                    success: {
                        type: 'boolean'
                    },
                    message: {
                        type: 'string'
                    },
                    data: {
                        type: 'object'
                    }
                }
            }
        }
    },

    paths: {
        '/api/health': {
            get: {
                summary: 'Kiểm tra trạng thái server và database',
                responses: {
                    '200': {
                        description: 'Server online'
                    }
                }
            }
        },

        '/api/auth/register': {
            post: {
                summary: 'Đăng ký khách hàng',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['name', 'email', 'password'],
                                properties: {
                                    name: {
                                        type: 'string'
                                    },
                                    email: {
                                        type: 'string',
                                        format: 'email'
                                    },
                                    phone: {
                                        type: 'string'
                                    },
                                    password: {
                                        type: 'string',
                                        minLength: 8
                                    }
                                }
                            }
                        }
                    }
                },
                responses: {
                    '201': {
                        description: 'Đăng ký thành công'
                    },
                    '409': {
                        description: 'Email đã tồn tại'
                    }
                }
            }
        },

        '/api/auth/login': {
            post: {
                summary: 'Đăng nhập',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['email', 'password'],
                                properties: {
                                    email: {
                                        type: 'string'
                                    },
                                    password: {
                                        type: 'string'
                                    }
                                }
                            }
                        }
                    }
                },
                responses: {
                    '200': {
                        description: 'Trả JWT'
                    }
                }
            }
        },

        '/api/auth/me': {
            get: {
                summary: 'Thông tin tài khoản hiện tại',
                security: [
                    {
                        BearerAuth: []
                    }
                ],
                responses: {
                    '200': {
                        description: 'Thông tin user'
                    }
                }
            }
        },

        '/api/courts/pricing': {
            get: {
                summary: 'Bảng giá thuê sân theo buổi & loại ngày (vkl_bang_gia)',
                responses: {
                    '200': { description: 'Danh sách khung giá' }
                }
            }
        },

        '/api/courts/maintenance': {
            get: {
                summary: 'Danh sách lịch bảo trì sân (vkl_bao_tri_san)',
                responses: {
                    '200': { description: 'Danh sách bảo trì' }
                }
            },
            post: {
                summary: 'Tạo lịch bảo trì sân (Admin)',
                security: [{ BearerAuth: [] }],
                responses: {
                    '201': { description: 'Đã tạo lịch bảo trì' },
                    '409': { description: 'Trùng với lịch đặt sân hiện có' }
                }
            }
        },

        '/api/courts': {
            get: {
                summary: 'Danh sách sân kèm bảng giá',
                responses: {
                    '200': {
                        description: 'Danh sách sân'
                    }
                }
            },
            post: {
                summary: 'Thêm sân (Admin)',
                security: [
                    {
                        BearerAuth: []
                    }
                ],
                responses: {
                    '201': {
                        description: 'Đã tạo'
                    }
                }
            }
        },

        '/api/courts/{id}': {
            get: {
                summary: 'Chi tiết sân',
                parameters: [
                    {
                        name: 'id',
                        in: 'path',
                        required: true,
                        schema: {
                            type: 'integer'
                        }
                    }
                ],
                responses: {
                    '200': {
                        description: 'Chi tiết sân'
                    }
                }
            },
            put: {
                summary: 'Cập nhật sân (Admin)',
                security: [
                    {
                        BearerAuth: []
                    }
                ],
                responses: {
                    '200': {
                        description: 'Đã cập nhật'
                    }
                }
            },
            delete: {
                summary: 'Ngừng hoạt động sân (Admin)',
                security: [
                    {
                        BearerAuth: []
                    }
                ],
                responses: {
                    '200': {
                        description: 'Đã ngừng'
                    }
                }
            }
        },

        '/api/bookings': {
            get: {
                summary: 'Danh sách lịch đặt (Admin xem tất cả, khách xem của mình)',
                security: [
                    {
                        BearerAuth: []
                    }
                ],
                responses: {
                    '200': {
                        description: 'Danh sách'
                    }
                }
            },
            post: {
                summary: 'Đặt sân (tự động tính giá theo vkl_bang_gia, áp dụng khuyến mãi & dịch vụ)',
                security: [
                    {
                        BearerAuth: []
                    }
                ],
                responses: {
                    '201': {
                        description: 'Đã đặt'
                    },
                    '409': {
                        description: 'Trùng lịch hoặc sân đang bảo trì'
                    }
                }
            }
        },

        '/api/bookings/check-slots': {
            get: {
                summary: 'Kiểm tra khung giờ đã đặt & bảo trì',
                parameters: [
                    {
                        name: 'courtId',
                        in: 'query',
                        required: true,
                        schema: {
                            type: 'integer'
                        }
                    },
                    {
                        name: 'date',
                        in: 'query',
                        required: true,
                        schema: {
                            type: 'string',
                            format: 'date'
                        }
                    }
                ],
                responses: {
                    '200': {
                        description: 'Các khung giờ đã đặt và bảo trì'
                    }
                }
            }
        },

        '/api/bookings/{id}': {
            get: {
                summary: 'Chi tiết lịch đặt (kèm chi tiết giá, dịch vụ & lịch sử trạng thái)',
                security: [
                    {
                        BearerAuth: []
                    }
                ],
                responses: {
                    '200': {
                        description: 'Chi tiết'
                    }
                }
            }
        },

        '/api/bookings/{id}/services': {
            post: {
                summary: 'Thêm dịch vụ đi kèm cho lịch đặt (vkl_chi_tiet_dich_vu)',
                security: [{ BearerAuth: [] }],
                responses: {
                    '201': { description: 'Đã thêm dịch vụ' }
                }
            }
        },

        '/api/bookings/{id}/cancel': {
            patch: {
                summary: 'Khách hủy lịch chưa thanh toán',
                security: [
                    {
                        BearerAuth: []
                    }
                ],
                responses: {
                    '200': {
                        description: 'Đã hủy'
                    }
                }
            }
        },

        '/api/bookings/{id}/status': {
            put: {
                summary: 'Admin cập nhật trạng thái đặt',
                security: [
                    {
                        BearerAuth: []
                    }
                ],
                responses: {
                    '200': {
                        description: 'Đã cập nhật'
                    }
                }
            }
        },

        '/api/payments': {
            post: {
                summary: 'Ghi nhận thanh toán (vietqr, cash, bank_transfer)',
                security: [
                    {
                        BearerAuth: []
                    }
                ],
                responses: {
                    '201': {
                        description: 'Đã ghi nhận'
                    }
                }
            },
            get: {
                summary: 'Danh sách giao dịch (Admin)',
                security: [
                    {
                        BearerAuth: []
                    }
                ],
                responses: {
                    '200': {
                        description: 'Danh sách'
                    }
                }
            }
        },

        '/api/payments/{id}/refund': {
            patch: {
                summary: 'Admin ghi nhận hoàn tiền',
                security: [
                    {
                        BearerAuth: []
                    }
                ],
                responses: {
                    '200': {
                        description: 'Đã hoàn'
                    }
                }
            }
        },

        '/api/promotions': {
            get: {
                summary: 'Danh sách khuyến mãi đang hiệu lực',
                responses: {
                    '200': {
                        description: 'Danh sách'
                    }
                }
            },
            post: {
                summary: 'Tạo khuyến mãi (Admin)',
                security: [
                    {
                        BearerAuth: []
                    }
                ],
                responses: {
                    '201': {
                        description: 'Đã tạo'
                    }
                }
            }
        },

        '/api/promotions/check': {
            get: {
                summary: 'Kiểm tra & tính số tiền giảm theo mã khuyến mãi',
                responses: {
                    '200': { description: 'Thông tin giảm giá hợp lệ' }
                }
            }
        },

        '/api/users': {
            get: {
                summary: 'Danh sách người dùng (Admin)',
                security: [
                    {
                        BearerAuth: []
                    }
                ],
                responses: {
                    '200': {
                        description: 'Danh sách'
                    }
                }
            }
        },

        '/api/invoices': {
            get: {
                summary: 'Danh sách hóa đơn tổng hợp từ vkl_thanh_toan & vkl_lich_dat_san',
                security: [
                    {
                        BearerAuth: []
                    }
                ],
                responses: {
                    '200': {
                        description: 'Danh sách'
                    }
                }
            }
        },

        '/api/services': {
            get: {
                summary: 'Danh sách dịch vụ (vkl_dich_vu)',
                responses: {
                    '200': {
                        description: 'Danh sách'
                    }
                }
            },
            post: {
                summary: 'Thêm dịch vụ (Admin)',
                security: [
                    {
                        BearerAuth: []
                    }
                ],
                responses: {
                    '201': {
                        description: 'Đã tạo'
                    }
                }
            }
        },

        '/api/consultations': {
            post: {
                summary: 'Gửi yêu cầu tư vấn (vkl_tu_van)',
                responses: {
                    '201': { description: 'Đã gửi yêu cầu' }
                }
            },
            get: {
                summary: 'Danh sách yêu cầu tư vấn (Admin)',
                security: [{ BearerAuth: [] }],
                responses: {
                    '200': { description: 'Danh sách yêu cầu tư vấn' }
                }
            }
        },

        '/api/dashboard/overview': {
            get: {
                summary: 'Thống kê tổng quan (Admin)',
                security: [
                    {
                        BearerAuth: []
                    }
                ],
                responses: {
                    '200': {
                        description: 'Thống kê'
                    }
                }
            }
        }
    }
};

export const swaggerHtml = `
<!doctype html>
<html>
    <head>
        <meta charset="utf-8">
        <title>PicklePro API Docs</title>

        <link
            rel="stylesheet"
            href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css"
        >
    </head>

    <body>
        <div id="swagger-ui"></div>

        <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>

        <script>
            SwaggerUIBundle({
                url: '/api-docs.json',
                dom_id: '#swagger-ui'
            });
        </script>
    </body>
</html>
`;