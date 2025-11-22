// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * Simple contract to emit verification receipts on World Chain
 * Just emits an event - cheapest gas, fully verifiable
 */
contract VerificationReceipt {
    event VerificationRecorded(
        bytes32 indexed nullifierHash,
        string indexed verifiedEns,
        string field,
        bytes32 fieldHash,
        bytes32 indexed merkleRoot
    );

    function recordVerification(
        bytes32 nullifierHash,
        string calldata verifiedEns,
        string calldata field,
        bytes32 fieldHash,
        bytes32 merkleRoot
    ) external {
        emit VerificationRecorded(
            nullifierHash,
            verifiedEns,
            field,
            fieldHash,
            merkleRoot
        );
    }
}

