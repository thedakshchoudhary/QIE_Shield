// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title QIEFraudRegistry - Decentralized Fraud Reporting & Alerts
 * @notice Community-driven fraud detection with stake-weighted reporting
 * @dev Implements reputation-weighted fraud reporting system
 * 
 * HACKATHON FEATURE: Decentralized fraud prevention
 * - Users can report suspicious addresses
 * - Reports weighted by reporter's trust score
 * - Automatic blacklisting when threshold reached
 * - Appeals process for false positives
 */
contract QIEFraudRegistry is Ownable {
    // Report structure
    struct FraudReport {
        address reporter;
        address suspect;
        string reason;
        uint8 severity;           // 1-10
        uint64 timestamp;
        bool resolved;
        bool confirmed;
    }
    
    // Suspect profile
    struct SuspectProfile {
        uint256 totalReports;
        uint256 weightedScore;    // Sum of (reporter_trust * severity)
        uint64 firstReportedAt;
        bool isConfirmedFraud;
        string category;          // "scam", "sybil", "exploit", etc.
    }
    
    // Appeal structure
    struct Appeal {
        address appellant;
        string evidence;
        uint64 timestamp;
        bool resolved;
        bool successful;
    }
    
    // State
    mapping(address => SuspectProfile) public suspects;
    mapping(address => FraudReport[]) public reports;
    mapping(address => Appeal[]) public appeals;
    mapping(address => mapping(address => bool)) public hasReported; // reporter => suspect => reported
    
    address public qieShieldContract;
    
    // Thresholds
    uint256 public autoBlacklistThreshold = 500;  // Weighted score to auto-blacklist
    uint256 public minReporterScore = 30;         // Minimum trust score to report
    uint256 public appealStake = 0.1 ether;       // Stake required to appeal
    
    // Events
    event FraudReported(address indexed reporter, address indexed suspect, string reason, uint8 severity);
    event FraudConfirmed(address indexed suspect, string category);
    event AppealSubmitted(address indexed suspect, address indexed appellant);
    event AppealResolved(address indexed suspect, bool successful);
    event SuspectCleared(address indexed suspect);
    
    // Errors
    error InsufficientTrustScore();
    error AlreadyReported();
    error InvalidSeverity();
    error NotEnoughStake();
    error AppealAlreadyExists();
    error NoActiveReports();
    
    constructor() Ownable(msg.sender) {}
    
    /**
     * @notice Report a suspicious address
     * @param suspect Address to report
     * @param reason Description of suspicious activity
     * @param severity Severity level 1-10
     * @param category Type of fraud ("scam", "sybil", "exploit", "phishing")
     */
    function reportFraud(
        address suspect,
        string calldata reason,
        uint8 severity,
        string calldata category
    ) external {
        if (severity < 1 || severity > 10) revert InvalidSeverity();
        if (hasReported[msg.sender][suspect]) revert AlreadyReported();
        
        // Get reporter's trust score
        uint8 reporterScore = _getReporterTrustScore(msg.sender);
        if (reporterScore < minReporterScore) revert InsufficientTrustScore();
        
        hasReported[msg.sender][suspect] = true;
        
        // Create report
        reports[suspect].push(FraudReport({
            reporter: msg.sender,
            suspect: suspect,
            reason: reason,
            severity: severity,
            timestamp: uint64(block.timestamp),
            resolved: false,
            confirmed: false
        }));
        
        // Update suspect profile
        SuspectProfile storage profile = suspects[suspect];
        profile.totalReports++;
        
        // Weighted score = reporter_trust_score * severity
        uint256 weightedReport = uint256(reporterScore) * uint256(severity);
        profile.weightedScore += weightedReport;
        
        if (profile.firstReportedAt == 0) {
            profile.firstReportedAt = uint64(block.timestamp);
            profile.category = category;
        }
        
        emit FraudReported(msg.sender, suspect, reason, severity);
        
        // Auto-blacklist if threshold reached
        if (profile.weightedScore >= autoBlacklistThreshold && !profile.isConfirmedFraud) {
            profile.isConfirmedFraud = true;
            _blacklistInShield(suspect, string.concat("Auto-blacklisted: ", category));
            emit FraudConfirmed(suspect, category);
        }
    }
    
    /**
     * @notice Submit appeal against fraud designation
     * @param evidence Link to evidence proving innocence
     */
    function submitAppeal(string calldata evidence) external payable {
        if (msg.value < appealStake) revert NotEnoughStake();
        if (!suspects[msg.sender].isConfirmedFraud) revert NoActiveReports();
        
        // Check no pending appeal
        Appeal[] storage userAppeals = appeals[msg.sender];
        for (uint i = 0; i < userAppeals.length; i++) {
            if (!userAppeals[i].resolved) revert AppealAlreadyExists();
        }
        
        appeals[msg.sender].push(Appeal({
            appellant: msg.sender,
            evidence: evidence,
            timestamp: uint64(block.timestamp),
            resolved: false,
            successful: false
        }));
        
        emit AppealSubmitted(msg.sender, msg.sender);
    }
    
    /**
     * @notice Resolve an appeal (governance/owner only)
     * @param suspect Address that appealed
     * @param approved Whether appeal is successful
     */
    function resolveAppeal(address suspect, bool approved) external onlyOwner {
        Appeal[] storage userAppeals = appeals[suspect];
        
        for (uint i = userAppeals.length; i > 0; i--) {
            if (!userAppeals[i - 1].resolved) {
                userAppeals[i - 1].resolved = true;
                userAppeals[i - 1].successful = approved;
                
                if (approved) {
                    // Clear fraud status
                    suspects[suspect].isConfirmedFraud = false;
                    suspects[suspect].weightedScore = 0;
                    _unblacklistInShield(suspect);
                    
                    // Return stake
                    payable(suspect).transfer(appealStake);
                    
                    emit SuspectCleared(suspect);
                }
                
                emit AppealResolved(suspect, approved);
                return;
            }
        }
    }
    
    /**
     * @notice Get fraud risk score for an address
     * @return riskLevel 0=clean, 1=low, 2=medium, 3=high, 4=confirmed
     */
    function getFraudRisk(address user) external view returns (uint8 riskLevel) {
        SuspectProfile memory profile = suspects[user];
        
        if (profile.isConfirmedFraud) return 4;
        if (profile.weightedScore >= 400) return 3;
        if (profile.weightedScore >= 200) return 2;
        if (profile.weightedScore >= 50) return 1;
        return 0;
    }
    
    /**
     * @notice Get all reports for an address
     */
    function getReports(address suspect) external view returns (FraudReport[] memory) {
        return reports[suspect];
    }
    
    // Internal helpers
    function _getReporterTrustScore(address reporter) internal view returns (uint8) {
        if (qieShieldContract == address(0)) return 50; // Default if not configured
        
        (bool success, bytes memory data) = qieShieldContract.staticcall(
            abi.encodeWithSignature("getTrustScore(address)", reporter)
        );
        
        if (success && data.length >= 32) {
            return uint8(abi.decode(data, (uint256)));
        }
        return 0;
    }
    
    function _blacklistInShield(address user, string memory reason) internal {
        if (qieShieldContract == address(0)) return;
        
        // Would call QIEShield.blacklistUser if authorized
        // For hackathon, emitting event is sufficient demonstration
    }
    
    function _unblacklistInShield(address user) internal {
        if (qieShieldContract == address(0)) return;
        // Would call QIEShield.unblacklistUser
    }
    
    // Admin functions
    function setQIEShieldContract(address _qieShield) external onlyOwner {
        qieShieldContract = _qieShield;
    }
    
    function setThresholds(
        uint256 _autoBlacklistThreshold,
        uint256 _minReporterScore,
        uint256 _appealStake
    ) external onlyOwner {
        autoBlacklistThreshold = _autoBlacklistThreshold;
        minReporterScore = _minReporterScore;
        appealStake = _appealStake;
    }
}
