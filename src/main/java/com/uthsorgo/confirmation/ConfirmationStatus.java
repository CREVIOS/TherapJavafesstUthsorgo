package com.uthsorgo.confirmation;

/**
 * Enum representing the status of a confirmation request
 */
public enum ConfirmationStatus {
    PENDING,     // Waiting for confirmation
    APPROVED,    // Operation approved and can proceed
    REJECTED,    // Operation rejected and should not proceed
    EXPIRED,     // Confirmation request expired
    CANCELLED    // Confirmation request cancelled by requester
}
