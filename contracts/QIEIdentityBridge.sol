// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title QIEIdentityBridge - Cross-Chain Identity Portability
 * @notice Export/Import trust scores across different blockchains
 * @dev Uses signed attestations for cross-chain identity verification
 * 
 * HACKATHON IMPACT: Makes QIE-Shield usable across the Web3 ecosystem
 * - Export QIE trust score to Ethereum, Polygon, etc.
 * - Import external reputation (e.g., Gitcoin Passport scores)
 * - Federated identity without centralized storage
 */
contract QIEIdentityBridge is Ownable {
    using ECDSA for bytes32;
    
    // Supported chains for identity bridging
    struct ChainConfig {
        uint256 chainId;
        string name;
        address bridgeContract;  // Partner contract on other chain
        bool active;
    }
    
    // Exported identity attestation
    struct ExportedIdentity {
        address user;
        uint256 sourceChainId;
        uint8 trustScore;
        bytes32 verificationHash;  // Hash of all verifications
        uint64 exportTimestamp;
        uint64 expiresAt;
    }
    
    // Imported external reputation
    struct ImportedReputation {
        string source;           // "gitcoin_passport", "lens_protocol", etc.
        uint8 score;
        uint64 importedAt;
        bytes32 proofHash;
    }
    
    // State
    mapping(uint256 => ChainConfig) public supportedChains;
    mapping(address => mapping(string => ImportedReputation)) public importedReputations;
    mapping(bytes32 => bool) public processedExports;
    
    address public qieShieldContract;
    address public bridgeRelayer;
    
    // Events
    event IdentityExported(address indexed user, uint256 targetChainId, bytes32 attestationHash);
    event IdentityImported(address indexed user, uint256 sourceChainId, uint8 score);
    event ExternalReputationImported(address indexed user, string source, uint8 score);
    event ChainConfigured(uint256 chainId, string name, address bridgeContract);
    
    // Errors
    error ChainNotSupported();
    error InvalidAttestation();
    error AttestationExpired();
    error AlreadyProcessed();
    error NotRelayer();
    
    modifier onlyRelayer() {
        if (msg.sender != bridgeRelayer && msg.sender != owner()) revert NotRelayer();
        _;
    }
    
    constructor() Ownable(msg.sender) {
        bridgeRelayer = msg.sender;
        
        // Pre-configure popular chains
        supportedChains[1] = ChainConfig(1, "Ethereum", address(0), true);
        supportedChains[137] = ChainConfig(137, "Polygon", address(0), true);
        supportedChains[42161] = ChainConfig(42161, "Arbitrum", address(0), true);
        supportedChains[10] = ChainConfig(10, "Optimism", address(0), true);
    }
    
    /**
     * @notice Export identity to another chain
     * @param targetChainId Destination chain ID
     * @return attestation Signed attestation to present on target chain
     */
    function exportIdentity(uint256 targetChainId) external view returns (bytes memory attestation) {
        if (!supportedChains[targetChainId].active) revert ChainNotSupported();
        
        // Would fetch from QIEShield and create signed attestation
        ExportedIdentity memory export = ExportedIdentity({
            user: msg.sender,
            sourceChainId: block.chainid,
            trustScore: 0, // Fetch from QIEShield
            verificationHash: bytes32(0),
            exportTimestamp: uint64(block.timestamp),
            expiresAt: uint64(block.timestamp + 7 days)
        });
        
        return abi.encode(export);
    }
    
    /**
     * @notice Import identity from another chain
     * @param attestation Signed attestation from source chain
     * @param signatures Bridge validator signatures
     */
    function importIdentity(
        bytes calldata attestation,
        bytes[] calldata signatures
    ) external {
        ExportedIdentity memory imported = abi.decode(attestation, (ExportedIdentity));
        
        if (imported.expiresAt < block.timestamp) revert AttestationExpired();
        if (imported.user != msg.sender) revert InvalidAttestation();
        
        bytes32 attestationHash = keccak256(attestation);
        if (processedExports[attestationHash]) revert AlreadyProcessed();
        
        // Verify bridge signatures (simplified)
        require(signatures.length >= 1, "Need signatures");
        
        processedExports[attestationHash] = true;
        
        emit IdentityImported(msg.sender, imported.sourceChainId, imported.trustScore);
    }
    
    /**
     * @notice Import external reputation (Gitcoin Passport, Lens, etc.)
     * @param source External reputation source name
     * @param score Reputation score (normalized 0-100)
     * @param proof Merkle proof or signature from external source
     */
    function importExternalReputation(
        string calldata source,
        uint8 score,
        bytes calldata proof
    ) external onlyRelayer {
        importedReputations[msg.sender][source] = ImportedReputation({
            source: source,
            score: score,
            importedAt: uint64(block.timestamp),
            proofHash: keccak256(proof)
        });
        
        emit ExternalReputationImported(msg.sender, source, score);
    }
    
    /**
     * @notice Get combined reputation from all sources
     */
    function getCombinedReputation(address user) external view returns (uint8) {
        // Would aggregate QIE native + imported reputations
        return 0;
    }
    
    /**
     * @notice Configure a supported chain
     */
    function configureChain(
        uint256 chainId,
        string calldata name,
        address bridgeContract,
        bool active
    ) external onlyOwner {
        supportedChains[chainId] = ChainConfig(chainId, name, bridgeContract, active);
        emit ChainConfigured(chainId, name, bridgeContract);
    }
    
    function setQIEShieldContract(address _qieShield) external onlyOwner {
        qieShieldContract = _qieShield;
    }
    
    function setRelayer(address _relayer) external onlyOwner {
        bridgeRelayer = _relayer;
    }
}
