const Joi = require('joi');

// Define regex patterns
const nameRegex = /^[a-zA-Z\s]+$/; // Only letters and spaces
const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>])[A-Za-z\d!@#$%^&*(),.?":{}|<>]{6,}$/; // Minimum 6 characters, at least one letter, one number, and one special character

// Validation for creating a user
const userCreate = {
    body: Joi.object({
        name: Joi.string()
            .pattern(nameRegex)
            .min(2)
            .optional()
            .messages({
                'string.pattern.base': 'Name must contain only letters and spaces.',
                'string.min': 'Name must be at least 2 characters long.',
                'any.required': 'Name is required.'
            }),
        email: Joi.string()
            .email()
            .required()
            .messages({
                'string.email': 'Email must be a valid email address.',
                'any.required': 'Email is required.'
            }),
        password: Joi.string()
            .pattern(passwordRegex)
            .min(6)
            .required()
            .messages({
                'string.pattern.base': 'Password must be at least 6 characters long and contain at least one letter, one number, and one special character.',
                'string.min': 'Password must be at least 6 characters long.',
                'any.required': 'Password is required.'
            })
    })
};

// Validation for logging in a user
const loginUser = {
    body: Joi.object({
        email: Joi.string()
            .email()
            .required()
            .messages({
                'string.email': 'Email must be a valid email address.',
                'any.required': 'Email is required.'
            }),
        password: Joi.string()
            .required()
            .messages({
                'any.required': 'Password is required.'
            }),
        confirmPassword: Joi.string()
            .required()
            .messages({
                'any.required': 'Confirm Password is required.'
            })
    })
};

// Validation for verifying OTP
const verifyOTP = {
    body: Joi.object({
        email: Joi.string()
            .email()
            .required()
            .messages({
                'string.email': 'Email must be a valid email address.',
                'any.required': 'Email is required.'
            }),
        otp: Joi.number()
            .required()
            .messages({
                'any.required': 'OTP is required.'
            })
    })
};

// Validation for resending OTP
const resendOTP = {
    body: Joi.object({
        email: Joi.string()
            .email()
            .required()
            .messages({
                'string.email': 'Email must be a valid email address.',
                'any.required': 'Email is required.'
            }),
        type: Joi.string()
            .required()
            .messages({
                'any.required': 'Type is required.'
            })
    })
};

// Validation for forgot password
const forgotPassword = {
    body: Joi.object({
        email: Joi.string()
            .email()
            .required()
            .messages({
                'string.email': 'Email must be a valid email address.',
                'any.required': 'Email is required.'
            })
    })
};

// Validation for reset password
const resetPassword = {
    body: Joi.object({
        email: Joi.string()
            .email()
            .required()
            .messages({
                'string.email': 'Email must be a valid email address.',
                'any.required': 'Email is required.'
            }),
        password: Joi.string()
            .required()
            .messages({
                'any.required': 'Password is required.'
            }),
        confirmPassword: Joi.string()
            .required()
            .messages({
                'any.required': 'Confirm Password is required.'
            })
    })
};

// Validation for getting a user by ID
const getUserById = {
    params: Joi.object({
        userId: Joi.string()
            .required()
            .messages({
                'any.required': 'User ID is required.'
            })
    })
};

// Validation for deleting a user by ID
const deleteUserById = {
    params: Joi.object({
        userId: Joi.string()
            .required()
            .messages({
                'any.required': 'User ID is required.'
            })
    })
};

// Validation for updating a user by ID
const updateUser = {
    params: Joi.object({
        userId: Joi.string()
            .required()
            .messages({
                'any.required': 'User ID is required.'
            })
    })
};

module.exports = {
    userCreate,
    loginUser,
    verifyOTP,
    getUserById,
    deleteUserById,
    updateUser,
    resendOTP,
    forgotPassword,
    resetPassword
};
