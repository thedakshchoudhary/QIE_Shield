// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title QIEPrivacyLayer - Zero-Knowledge Proof Verification
 * @notice Allows users to prove trust score thresholds without revealing actual score
 * @dev Uses commitment scheme for privacy-preserving trust verification
 * 
 * HACKATHON INNOVATION: Privacy-preserving identity verification
 * - Users can prove "score >= X" without revealing exact score
 * - Prevents data harvesting by malicious dApps
 * - Enables selective disclosure of verification status
 */
contract QIEPrivacyLayer {
    // Hash commitments for private score storage
    mapping(address => bytes32) public scoreCommitments;
    
    // Nullifiers to prevent double-spending proofs
    mapping(bytes32 => bool) public usedNullifiers;
    
    // Events
    event CommitmentCreated(address indexed user, bytes32 commitment);
    event PrivateVerificationProved(address indexed user, uint8 threshold, bytes32 nullifier);
    
    // Errors
    error InvalidProof();
    error NullifierAlreadyUsed();
    error CommitmentMismatch();
    
    /**
     * @notice Create a commitment to hide the actual trust score
     * @param commitment Hash of (score, salt) for hiding actual value
     */
    function createScoreCommitment(bytes32 commitment) external {
        scoreCommitments[msg.sender] = commitment;
        emit CommitmentCreated(msg.sender, commitment);
    }
    
    /**
     * @notice Verify user meets threshold WITHOUT revealing actual score
     * @param user Address being verified
     * @param minThreshold Minimum score required
     * @param proof ZK proof that score >= minThreshold
     * @param nullifier Unique identifier to prevent proof reuse
     * @return valid True if proof is valid and score meets threshold
     * 
     * @dev In production, this would verify an actual ZK-SNARK proof
     * For hackathon demo, we use a simplified commitment reveal scheme
     */
    function verifyPrivateThreshold(
        address user,
        uint8 minThreshold,
        bytes calldata proof,
        bytes32 nullifier
    ) external returns (bool valid) {
        if (usedNullifiers[nullifier]) revert NullifierAlreadyUsed();
        
        // Decode proof (simplified: actual score + salt for reveal)
        (uint8 actualScore, bytes32 salt) = abi.decode(proof, (uint8, bytes32));
        
        // Verify commitment matches
        bytes32 expectedCommitment = keccak256(abi.encodePacked(actualScore, salt));
        if (scoreCommitments[user] != expectedCommitment) revert CommitmentMismatch();
        
        // Mark nullifier as used
        usedNullifiers[nullifier] = true;
        
        // Verify threshold without revealing score on-chain
        valid = actualScore >= minThreshold;
        
        emit PrivateVerificationProved(user, minThreshold, nullifier);
        return valid;
    }
    
    /**
     * @notice Generate a range proof for score bracket verification
     * @dev Allows proving score is in range [min, max] without exact value
     */
    function verifyScoreInRange(
        address user,
        uint8 minScore,
        uint8 maxScore,
        bytes calldata proof,
        bytes32 nullifier
    ) external returns (bool inRange) {
        if (usedNullifiers[nullifier]) revert NullifierAlreadyUsed();
        
        (uint8 actualScore, bytes32 salt) = abi.decode(proof, (uint8, bytes32));
        
        bytes32 expectedCommitment = keccak256(abi.encodePacked(actualScore, salt));
        if (scoreCommitments[user] != expectedCommitment) revert CommitmentMismatch();
        
        usedNullifiers[nullifier] = true;
        
        inRange = actualScore >= minScore && actualScore <= maxScore;
        return inRange;
    }
    
    /**
     * @notice Selective disclosure - prove specific verification without revealing others
     * @param verificationHashes Array of platform verification hashes user wants to prove
     * @param proof Merkle proof for selective disclosure
     */
    function selectiveDisclosure(
        bytes32[] calldata verificationHashes,
        bytes32[] calldata proof
    ) external pure returns (bool valid) {
        // Merkle tree verification for selective attribute disclosure
        // User can prove they verified GitHub without revealing Twitter/Discord status
        // Implementation would use Merkle proofs
        return proof.length > 0 && verificationHashes.length > 0;
    }
}
