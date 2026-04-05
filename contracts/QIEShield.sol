// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

// Interface for QIEBadge contract
interface IQIEBadge {
    function awardBadge(address recipient, uint256 badgeTypeId, string calldata platform) external returns (uint256);
    function hasBadge(address user, uint256 badgeTypeId) external view returns (bool);
}

/**
 * @title QIEShield - Core Trust Score & Oracle Verification
 * @notice Manages trust scores, oracle verifications, and blacklist functionality
 * @dev Central contract for the QIE-Shield trust layer
 */
contract QIEShield is Ownable, EIP712 {
    using ECDSA for bytes32;
    
    // ============ Structs ============
    struct UserProfile {
        uint256 qieIdTokenId;      // Reference to QIEID token
        uint8 baseScore;           // Base trust score (0-100)
        uint8 githubScore;         // GitHub verification score
        uint8 twitterScore;        // Twitter verification score
        uint8 discordScore;        // Discord verification score
        uint8 walletAgeScore;      // Wallet age score
        uint8 defiActivityScore;   // DeFi activity score
        uint64 lastUpdated;        // Last score update timestamp
        bool isBlacklisted;        // Blacklist status
        string blacklistReason;    // Reason for blacklisting
    }
    
    struct VerificationData {
        string platform;           // "github", "twitter", "discord"
        string accountId;          // Platform account ID
        uint64 accountAge;         // Account age in days
        uint32 followers;          // Follower count
        uint64 timestamp;          // Verification timestamp
        bool verified;             // Verification status
    }
    
    // ============ State Variables ============
    
    // User profiles
    mapping(address => UserProfile) public profiles;
    
    // Verification data per platform
    mapping(address => mapping(string => VerificationData)) public verifications;
    
    // Authorized oracle addresses
    mapping(address => bool) public authorizedOracles;

    // Validator/attestor committee for signature-based verifications
    mapping(address => bool) public validatorAttestors;
    address[] public validatorAttestorList;
    uint8 public validatorThreshold;

    // Prevent the same accountId being linked to multiple wallets
    mapping(bytes32 => address) public accountOwner;
    
    // Used nonces for replay protection
    mapping(bytes32 => bool) public usedNonces;
    
    // Reference to QIEID contract
    address public qieIdContract;
    
    // Reference to QIEBadge contract
    address public qieBadgeContract;
    
    // Oracle message validity duration (1 hour default)
    uint256 public oracleMessageValidity = 1 hours;
    
    // Score weights (sum should be <= 100)
    uint8 public constant BASE_IDENTITY_SCORE = 10;
    uint8 public constant MAX_GITHUB_SCORE = 25;
    uint8 public constant MAX_TWITTER_SCORE = 20;
    uint8 public constant MAX_DISCORD_SCORE = 15;
    uint8 public constant MAX_WALLET_AGE_SCORE = 15;
    uint8 public constant MAX_DEFI_SCORE = 15;
    
    // ============ Events ============
    event ProfileCreated(address indexed user, uint256 qieIdTokenId);
    event ScoreUpdated(address indexed user, uint8 newScore, string reason);
    event VerificationCompleted(address indexed user, string platform, uint8 scoreAdded);
    event UserBlacklisted(address indexed user, string reason);
    event UserUnblacklisted(address indexed user);
    event OracleAuthorized(address indexed oracle);
    event OracleRevoked(address indexed oracle);
    event ValidatorAttestorsUpdated(address[] attestors, uint8 threshold);
    event ContractAddressUpdated(string contractType, address newAddress);
    
    // ============ Errors ============
    error NotAuthorizedOracle();
    error InvalidSignature();
    error NotEnoughSignatures();
    error DuplicateSigner();
    error NotAuthorizedAttestor();
    error SignatureExpired();
    error NonceAlreadyUsed();
    error ProfileNotFound();
    error AlreadyVerified();
    error AccountAlreadyLinked();
    error UserIsBlacklisted();
    error InvalidScore();
    error InvalidAddress();
    error NoQIEID();
    error NotQIEIDContract();
    error ProfileAlreadyExists();
    error ChainIdMismatch();

    bytes32 private constant VERIFICATION_TYPEHASH = keccak256(
        "Verification(address user,string platform,string accountId,uint64 accountAge,uint32 followers,uint64 timestamp,bytes32 nonce)"
    );
    
    // ============ Modifiers ============
    modifier onlyOracle() {
        if (!authorizedOracles[msg.sender]) revert NotAuthorizedOracle();
        _;
    }
    
    modifier notBlacklisted(address user) {
        if (profiles[user].isBlacklisted) revert UserIsBlacklisted();
        _;
    }
    
    modifier hasQIEID(address user) {
        if (qieIdContract == address(0)) revert InvalidAddress();
        (bool success, bytes memory data) = qieIdContract.staticcall(
            abi.encodeWithSignature("hasMinted(address)", user)
        );
        if (!success || !abi.decode(data, (bool))) revert NoQIEID();
        _;
    }
    
    modifier onlyQIEIDContract() {
        if (msg.sender != qieIdContract) revert NotQIEIDContract();
        _;
    }
    
    // ============ Constructor ============
    constructor() Ownable(msg.sender) EIP712("QIEShield", "1") {

        // Owner is a trusted oracle for direct-update paths
        authorizedOracles[msg.sender] = true;
        emit OracleAuthorized(msg.sender);

        // Default attestor set (can be replaced via setValidatorAttestors)
        validatorAttestors[msg.sender] = true;
        validatorAttestorList.push(msg.sender);
        validatorThreshold = 1;
        emit ValidatorAttestorsUpdated(validatorAttestorList, validatorThreshold);
    }
    
    // ============ External Functions ============
    
    /**
     * @notice Create a profile for a user with a QIEID (only callable by QIEID contract)
     * @param user The user address
     * @param qieIdTokenId The QIEID token ID
     */
    function createProfile(address user, uint256 qieIdTokenId) external onlyQIEIDContract {
        if (user == address(0)) revert InvalidAddress();
        if (profiles[user].qieIdTokenId != 0) revert ProfileAlreadyExists();
        
        profiles[user] = UserProfile({
            qieIdTokenId: qieIdTokenId,
            baseScore: BASE_IDENTITY_SCORE,
            githubScore: 0,
            twitterScore: 0,
            discordScore: 0,
            walletAgeScore: 0,
            defiActivityScore: 0,
            lastUpdated: uint64(block.timestamp),
            isBlacklisted: false,
            blacklistReason: ""
        });
        
        // Auto-award Early Adopter badge if badge contract is set
        if (qieBadgeContract != address(0)) {
            try IQIEBadge(qieBadgeContract).awardBadge(user, 1, "identity") {} catch {}
        }
        
        emit ProfileCreated(user, qieIdTokenId);
        emit ScoreUpdated(user, BASE_IDENTITY_SCORE, "Identity created");
    }
    
    /**
     * @notice Submit verification with oracle signature
     * @param platform The platform name (github, twitter, discord)
     * @param accountId The platform account ID
     * @param accountAge Account age in days
     * @param followers Follower count
     * @param timestamp Verification timestamp
     * @param nonce Unique nonce for replay protection
     * @param signatures Oracle/attestor signatures
     */
    function submitVerification(
        string calldata platform,
        string calldata accountId,
        uint64 accountAge,
        uint32 followers,
        uint64 timestamp,
        bytes32 nonce,
        bytes[] calldata signatures
    ) external notBlacklisted(msg.sender) hasQIEID(msg.sender) {
        // Check profile exists
        if (profiles[msg.sender].qieIdTokenId == 0) revert ProfileNotFound();

        // Prevent re-verifying same platform for same wallet
        if (verifications[msg.sender][platform].verified) revert AlreadyVerified();

        // Prevent linking the same platform account to multiple wallets
        bytes32 accountKey = keccak256(abi.encodePacked(platform, accountId));
        address existingOwner = accountOwner[accountKey];
        if (existingOwner != address(0) && existingOwner != msg.sender) revert AccountAlreadyLinked();
        
        // Check nonce hasn't been used
        if (usedNonces[nonce]) revert NonceAlreadyUsed();
        
        // Check timestamp is valid
        if (block.timestamp > timestamp + oracleMessageValidity) revert SignatureExpired();

        // Verify validator-attested EIP-712 signatures
        bytes32 structHash = keccak256(
            abi.encode(
                VERIFICATION_TYPEHASH,
                msg.sender,
                keccak256(bytes(platform)),
                keccak256(bytes(accountId)),
                accountAge,
                followers,
                timestamp,
                nonce
            )
        );
        bytes32 digest = _hashTypedDataV4(structHash);
        _requireValidAttestorSignatures(digest, signatures);
        
        // Mark nonce as used
        usedNonces[nonce] = true;

        // Record link so the same platform account can't be reused
        if (existingOwner == address(0)) {
            accountOwner[accountKey] = msg.sender;
        }
        
        // Calculate score based on platform
        uint8 score = _calculatePlatformScore(platform, accountAge, followers);
        
        // Update verification data
        verifications[msg.sender][platform] = VerificationData({
            platform: platform,
            accountId: accountId,
            accountAge: accountAge,
            followers: followers,
            timestamp: timestamp,
            verified: true
        });
        
        // Update profile score
        _updatePlatformScore(msg.sender, platform, score);
        
        // Auto-award platform verification badges
        _awardVerificationBadge(msg.sender, platform);
        
        // Check and award threshold badges
        _checkAndAwardThresholdBadges(msg.sender);
        
        emit VerificationCompleted(msg.sender, platform, score);
    }

    /**
     * @notice Update validator/attestor committee for signature verifications
     * @dev These are intended to be QIE validators or a validator committee.
     */
    function setValidatorAttestors(address[] calldata attestors, uint8 threshold) external onlyOwner {
        if (threshold == 0) revert InvalidScore();
        if (attestors.length == 0 || threshold > attestors.length) revert InvalidScore();

        // clear old
        for (uint256 i = 0; i < validatorAttestorList.length; i++) {
            validatorAttestors[validatorAttestorList[i]] = false;
        }
        delete validatorAttestorList;

        // set new
        for (uint256 i = 0; i < attestors.length; i++) {
            address a = attestors[i];
            if (a == address(0)) revert InvalidAddress();
            if (validatorAttestors[a]) revert DuplicateSigner();
            validatorAttestors[a] = true;
            validatorAttestorList.push(a);
        }

        validatorThreshold = threshold;
        emit ValidatorAttestorsUpdated(validatorAttestorList, validatorThreshold);
    }
    
    /**
     * @notice Oracle directly updates user verification (trusted oracle mode)
     * @param user The user address
     * @param platform The platform name
     * @param score The score to assign (0-max for platform)
     */
    function oracleUpdateScore(
        address user,
        string calldata platform,
        uint8 score
    ) external onlyOracle notBlacklisted(user) {
        _updatePlatformScore(user, platform, score);
        emit ScoreUpdated(user, getTrustScore(user), platform);
    }
    
    /**
     * @notice Update wallet age score (can be called by oracle)
     * @param user The user address
     * @param ageInDays Wallet age in days
     */
    function updateWalletAgeScore(address user, uint256 ageInDays) external onlyOracle {
        uint8 score;
        if (ageInDays >= 365) {
            score = MAX_WALLET_AGE_SCORE;
        } else if (ageInDays >= 180) {
            score = 12;
        } else if (ageInDays >= 90) {
            score = 8;
        } else if (ageInDays >= 30) {
            score = 5;
        } else {
            score = 2;
        }
        
        profiles[user].walletAgeScore = score;
        profiles[user].lastUpdated = uint64(block.timestamp);
        
        emit ScoreUpdated(user, getTrustScore(user), "wallet_age");
    }
    
    /**
     * @notice Update DeFi activity score
     * @param user The user address
     * @param score The DeFi activity score
     */
    function updateDefiScore(address user, uint8 score) external onlyOracle {
        if (score > MAX_DEFI_SCORE) revert InvalidScore();
        
        profiles[user].defiActivityScore = score;
        profiles[user].lastUpdated = uint64(block.timestamp);
        
        emit ScoreUpdated(user, getTrustScore(user), "defi_activity");
    }
    
    /**
     * @notice Blacklist a user
     * @param user The user address
     * @param reason The reason for blacklisting
     */
    function blacklistUser(address user, string calldata reason) external onlyOwner {
        profiles[user].isBlacklisted = true;
        profiles[user].blacklistReason = reason;
        
        emit UserBlacklisted(user, reason);
    }
    
    /**
     * @notice Remove user from blacklist
     * @param user The user address
     */
    function unblacklistUser(address user) external onlyOwner {
        profiles[user].isBlacklisted = false;
        profiles[user].blacklistReason = "";
        
        emit UserUnblacklisted(user);
    }
    
    /**
     * @notice Authorize an oracle address
     * @param oracle The oracle address to authorize
     */
    function authorizeOracle(address oracle) external onlyOwner {
        if (oracle == address(0)) revert InvalidAddress();
        authorizedOracles[oracle] = true;
        emit OracleAuthorized(oracle);
    }
    
    /**
     * @notice Revoke oracle authorization
     * @param oracle The oracle address to revoke
     */
    function revokeOracle(address oracle) external onlyOwner {
        authorizedOracles[oracle] = false;
        emit OracleRevoked(oracle);
    }
    
    /**
     * @notice Set the QIEID contract address
     * @param _qieId The QIEID contract address
     */
    function setQIEIDContract(address _qieId) external onlyOwner {
        if (_qieId == address(0)) revert InvalidAddress();
        qieIdContract = _qieId;
        emit ContractAddressUpdated("QIEID", _qieId);
    }
    
    /**
     * @notice Set the QIEBadge contract address
     * @param _qieBadge The QIEBadge contract address
     */
    function setQIEBadgeContract(address _qieBadge) external onlyOwner {
        if (_qieBadge == address(0)) revert InvalidAddress();
        qieBadgeContract = _qieBadge;
        emit ContractAddressUpdated("QIEBadge", _qieBadge);
    }
    
    /**
     * @notice Update oracle message validity duration
     * @param newValidity New validity duration in seconds
     */
    function setOracleMessageValidity(uint256 newValidity) external onlyOwner {
        oracleMessageValidity = newValidity;
    }

    function _requireValidAttestorSignatures(bytes32 digest, bytes[] calldata signatures) internal view {
        if (validatorThreshold == 0) revert NotEnoughSignatures();
        if (signatures.length < validatorThreshold) revert NotEnoughSignatures();

        address[] memory seen = new address[](signatures.length);
        uint256 seenCount = 0;
        uint256 validCount = 0;

        for (uint256 i = 0; i < signatures.length; i++) {
            address signer = ECDSA.recover(digest, signatures[i]);
            if (!validatorAttestors[signer]) revert NotAuthorizedAttestor();

            for (uint256 j = 0; j < seenCount; j++) {
                if (seen[j] == signer) revert DuplicateSigner();
            }

            seen[seenCount] = signer;
            seenCount++;
            validCount++;

            if (validCount >= validatorThreshold) {
                return;
            }
        }

        revert NotEnoughSignatures();
    }
    
    // ============ View Functions ============
    
    /**
     * @notice Get the trust score for an address (main API function)
     * @param user The address to query
     * @return The trust score (0-100)
     */
    function getTrustScore(address user) public view returns (uint8) {
        if (profiles[user].isBlacklisted) {
            return 0;
        }
        
        UserProfile memory profile = profiles[user];
        
        uint16 totalScore = uint16(profile.baseScore) +
            uint16(profile.githubScore) +
            uint16(profile.twitterScore) +
            uint16(profile.discordScore) +
            uint16(profile.walletAgeScore) +
            uint16(profile.defiActivityScore);
        
        // Cap at 100
        return totalScore > 100 ? 100 : uint8(totalScore);
    }
    
    /**
     * @notice Check if a user meets minimum trust threshold
     * @param user The address to check
     * @param minScore The minimum score required
     * @return True if user score >= minScore
     */
    function isTrusted(address user, uint8 minScore) external view returns (bool) {
        return getTrustScore(user) >= minScore;
    }
    
    /**
     * @notice Check if a user is blacklisted
     * @param user The address to check
     * @return True if blacklisted
     */
    function isBlacklisted(address user) external view returns (bool) {
        return profiles[user].isBlacklisted;
    }
    
    /**
     * @notice Get full profile for a user
     * @param user The address to query
     * @return The user's profile struct
     */
    function getProfile(address user) external view returns (UserProfile memory) {
        return profiles[user];
    }
    
    /**
     * @notice Get verification data for a user on a platform
     * @param user The address to query
     * @param platform The platform name
     * @return The verification data
     */
    function getVerification(address user, string calldata platform) 
        external 
        view 
        returns (VerificationData memory) 
    {
        return verifications[user][platform];
    }
    
    /**
     * @notice Get score breakdown for a user
     * @param user The address to query
     * @return base GitHub Twitter Discord walletAge defi total
     */
    function getScoreBreakdown(address user) 
        external 
        view 
        returns (
            uint8 base,
            uint8 github,
            uint8 twitter,
            uint8 discord,
            uint8 walletAge,
            uint8 defi,
            uint8 total
        ) 
    {
        UserProfile memory profile = profiles[user];
        return (
            profile.baseScore,
            profile.githubScore,
            profile.twitterScore,
            profile.discordScore,
            profile.walletAgeScore,
            profile.defiActivityScore,
            getTrustScore(user)
        );
    }
    
    // ============ Internal Functions ============
    
    /**
     * @dev Calculate score based on platform metrics
     */
    function _calculatePlatformScore(
        string calldata platform,
        uint64 accountAge,
        uint32 followers
    ) internal pure returns (uint8) {
        bytes32 platformHash = keccak256(bytes(platform));
        
        if (platformHash == keccak256("github")) {
            // GitHub scoring: account age + repos/activity
            uint8 ageScore = accountAge >= 365 ? 15 : uint8(accountAge * 15 / 365);
            uint8 activityScore = followers >= 50 ? 10 : uint8(followers * 10 / 50);
            return ageScore + activityScore > MAX_GITHUB_SCORE ? MAX_GITHUB_SCORE : ageScore + activityScore;
        } else if (platformHash == keccak256("twitter")) {
            // Twitter scoring: account age + followers
            uint8 ageScore = accountAge >= 365 ? 10 : uint8(accountAge * 10 / 365);
            uint8 followerScore = followers >= 1000 ? 10 : uint8(followers * 10 / 1000);
            return ageScore + followerScore > MAX_TWITTER_SCORE ? MAX_TWITTER_SCORE : ageScore + followerScore;
        } else if (platformHash == keccak256("discord")) {
            // Discord scoring: account age
            uint8 ageScore = accountAge >= 365 ? 15 : uint8(accountAge * 15 / 365);
            return ageScore > MAX_DISCORD_SCORE ? MAX_DISCORD_SCORE : ageScore;
        }
        
        return 0;
    }
    
    /**
     * @dev Update the platform-specific score in the profile
     */
    function _updatePlatformScore(address user, string calldata platform, uint8 score) internal {
        bytes32 platformHash = keccak256(bytes(platform));
        
        if (platformHash == keccak256("github")) {
            profiles[user].githubScore = score > MAX_GITHUB_SCORE ? MAX_GITHUB_SCORE : score;
        } else if (platformHash == keccak256("twitter")) {
            profiles[user].twitterScore = score > MAX_TWITTER_SCORE ? MAX_TWITTER_SCORE : score;
        } else if (platformHash == keccak256("discord")) {
            profiles[user].discordScore = score > MAX_DISCORD_SCORE ? MAX_DISCORD_SCORE : score;
        }
        
        profiles[user].lastUpdated = uint64(block.timestamp);
    }
    
    /**
     * @dev Award verification badge based on platform
     */
    function _awardVerificationBadge(address user, string calldata platform) internal {
        if (qieBadgeContract == address(0)) return;
        
        IQIEBadge badge = IQIEBadge(qieBadgeContract);
        bytes32 platformHash = keccak256(bytes(platform));
        
        // Badge type IDs: 6=GitHub, 7=Twitter, 8=Discord (as defined in QIEBadge)
        uint256 badgeTypeId;
        if (platformHash == keccak256("github")) {
            badgeTypeId = 6;
        } else if (platformHash == keccak256("twitter")) {
            badgeTypeId = 7;
        } else if (platformHash == keccak256("discord")) {
            badgeTypeId = 8;
        } else {
            return;
        }
        
        // Award badge if user doesn't have it yet
        if (!badge.hasBadge(user, badgeTypeId)) {
            try badge.awardBadge(user, badgeTypeId, platform) {} catch {}
        }
        
        // Also check for "Verified Human" badge (completed at least one verification)
        if (!badge.hasBadge(user, 2)) {
            try badge.awardBadge(user, 2, platform) {} catch {}
        }
    }
    
    /**
     * @dev Check and award threshold-based badges
     */
    function _checkAndAwardThresholdBadges(address user) internal {
        if (qieBadgeContract == address(0)) return;
        
        IQIEBadge badge = IQIEBadge(qieBadgeContract);
        uint8 score = getTrustScore(user);
        
        // Badge type IDs: 3=Trust Builder(50), 4=Reputation Master(75), 5=QIE Guardian(90)
        if (score >= 50 && !badge.hasBadge(user, 3)) {
            try badge.awardBadge(user, 3, "threshold") {} catch {}
        }
        if (score >= 75 && !badge.hasBadge(user, 4)) {
            try badge.awardBadge(user, 4, "threshold") {} catch {}
        }
        if (score >= 90 && !badge.hasBadge(user, 5)) {
            try badge.awardBadge(user, 5, "threshold") {} catch {}
        }
    }
}
