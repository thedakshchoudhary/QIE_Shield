// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title QIEBadge - Achievement Badges (Soulbound)
 * @notice Non-transferable achievement badges for the QIE ecosystem
 * @dev Soulbound NFTs that represent verified achievements
 */
contract QIEBadge is ERC721, ERC721URIStorage, Ownable {
    // ============ Structs ============
    struct BadgeType {
        string name;
        string description;
        string imageURI;
        uint256 requiredScore;
        bool active;
    }
    
    struct UserBadge {
        uint256 badgeTypeId;
        uint64 earnedAt;
        string platform;        // Optional: platform that triggered the badge
    }
    
    // ============ State Variables ============
    uint256 private _tokenIdCounter;
    uint256 private _badgeTypeCounter;
    
    // Badge type definitions
    mapping(uint256 => BadgeType) public badgeTypes;
    
    // Token ID to badge info
    mapping(uint256 => UserBadge) public badgeInfo;
    
    // User address to badge type ID to token ID (tracks which badges user has)
    mapping(address => mapping(uint256 => uint256)) public userBadges;
    
    // User address to array of owned badge token IDs
    mapping(address => uint256[]) public userBadgeList;
    
    // Authorized minters (QIEShield contract + owner)
    mapping(address => bool) public authorizedMinters;
    
    // ============ Events ============
    event BadgeTypeCreated(uint256 indexed badgeTypeId, string name, uint256 requiredScore);
    event BadgeTypeUpdated(uint256 indexed badgeTypeId, string name, bool active);
    event BadgeAwarded(address indexed recipient, uint256 indexed tokenId, uint256 indexed badgeTypeId);
    event MinterAuthorized(address indexed minter);
    event MinterRevoked(address indexed minter);
    
    // ============ Errors ============
    error SoulboundToken();
    error AlreadyHasBadge();
    error BadgeTypeNotFound();
    error BadgeTypeInactive();
    error NotAuthorizedMinter();
    error InvalidAddress();
    error InsufficientScore();
    
    // ============ Modifiers ============
    modifier onlyAuthorizedMinter() {
        if (!authorizedMinters[msg.sender] && msg.sender != owner()) {
            revert NotAuthorizedMinter();
        }
        _;
    }
    
    // ============ Constructor ============
    constructor() ERC721("QIE Achievement Badge", "QIEBADGE") Ownable(msg.sender) {
        // Initialize default badge types
        _createDefaultBadges();
    }
    
    // ============ External Functions ============
    
    /**
     * @notice Create a new badge type
     * @param name Badge name
     * @param description Badge description
     * @param imageURI IPFS URI for badge image
     * @param requiredScore Minimum score required to earn this badge
     */
    function createBadgeType(
        string calldata name,
        string calldata description,
        string calldata imageURI,
        uint256 requiredScore
    ) external onlyOwner returns (uint256) {
        _badgeTypeCounter++;
        uint256 newBadgeTypeId = _badgeTypeCounter;
        
        badgeTypes[newBadgeTypeId] = BadgeType({
            name: name,
            description: description,
            imageURI: imageURI,
            requiredScore: requiredScore,
            active: true
        });
        
        emit BadgeTypeCreated(newBadgeTypeId, name, requiredScore);
        return newBadgeTypeId;
    }
    
    /**
     * @notice Update an existing badge type
     * @param badgeTypeId The badge type ID to update
     * @param name New name
     * @param description New description
     * @param imageURI New image URI
     * @param requiredScore New required score
     * @param active Whether the badge is active
     */
    function updateBadgeType(
        uint256 badgeTypeId,
        string calldata name,
        string calldata description,
        string calldata imageURI,
        uint256 requiredScore,
        bool active
    ) external onlyOwner {
        if (badgeTypes[badgeTypeId].requiredScore == 0 && bytes(badgeTypes[badgeTypeId].name).length == 0) {
            revert BadgeTypeNotFound();
        }
        
        badgeTypes[badgeTypeId] = BadgeType({
            name: name,
            description: description,
            imageURI: imageURI,
            requiredScore: requiredScore,
            active: active
        });
        
        emit BadgeTypeUpdated(badgeTypeId, name, active);
    }
    
    /**
     * @notice Award a badge to a user
     * @param recipient The address to receive the badge
     * @param badgeTypeId The type of badge to award
     * @param platform Optional platform that triggered the badge
     */
    function awardBadge(
        address recipient,
        uint256 badgeTypeId,
        string calldata platform
    ) external onlyAuthorizedMinter returns (uint256) {
        if (recipient == address(0)) revert InvalidAddress();
        
        BadgeType memory badgeType = badgeTypes[badgeTypeId];
        if (bytes(badgeType.name).length == 0) revert BadgeTypeNotFound();
        if (!badgeType.active) revert BadgeTypeInactive();
        
        // Check if user already has this badge type
        if (userBadges[recipient][badgeTypeId] != 0) revert AlreadyHasBadge();
        
        _tokenIdCounter++;
        uint256 newTokenId = _tokenIdCounter;
        
        // Store badge info
        badgeInfo[newTokenId] = UserBadge({
            badgeTypeId: badgeTypeId,
            earnedAt: uint64(block.timestamp),
            platform: platform
        });
        
        // Track user's badge
        userBadges[recipient][badgeTypeId] = newTokenId;
        userBadgeList[recipient].push(newTokenId);
        
        // Mint the badge
        _safeMint(recipient, newTokenId);
        _setTokenURI(newTokenId, badgeType.imageURI);
        
        emit BadgeAwarded(recipient, newTokenId, badgeTypeId);
        return newTokenId;
    }
    
    /**
     * @notice Authorize a minter address
     * @param minter The address to authorize
     */
    function authorizeMinter(address minter) external onlyOwner {
        if (minter == address(0)) revert InvalidAddress();
        authorizedMinters[minter] = true;
        emit MinterAuthorized(minter);
    }
    
    /**
     * @notice Revoke minter authorization
     * @param minter The address to revoke
     */
    function revokeMinter(address minter) external onlyOwner {
        authorizedMinters[minter] = false;
        emit MinterRevoked(minter);
    }
    
    // ============ View Functions ============
    
    /**
     * @notice Get all badges owned by a user
     * @param user The address to query
     * @return Array of token IDs
     */
    function getUserBadges(address user) external view returns (uint256[] memory) {
        return userBadgeList[user];
    }
    
    /**
     * @notice Get the number of badges a user has
     * @param user The address to query
     * @return Number of badges
     */
    function getUserBadgeCount(address user) external view returns (uint256) {
        return userBadgeList[user].length;
    }
    
    /**
     * @notice Check if a user has a specific badge type
     * @param user The address to check
     * @param badgeTypeId The badge type to check
     * @return True if user has the badge
     */
    function hasBadge(address user, uint256 badgeTypeId) external view returns (bool) {
        return userBadges[user][badgeTypeId] != 0;
    }
    
    /**
     * @notice Get badge type information
     * @param badgeTypeId The badge type ID
     * @return The badge type struct
     */
    function getBadgeType(uint256 badgeTypeId) external view returns (BadgeType memory) {
        return badgeTypes[badgeTypeId];
    }
    
    /**
     * @notice Get badge information for a token
     * @param tokenId The token ID
     * @return The user badge struct
     */
    function getBadgeInfo(uint256 tokenId) external view returns (UserBadge memory) {
        return badgeInfo[tokenId];
    }
    
    /**
     * @notice Get total number of badge types
     * @return Total count
     */
    function totalBadgeTypes() external view returns (uint256) {
        return _badgeTypeCounter;
    }
    
    /**
     * @notice Get total badges minted
     * @return Total count
     */
    function totalBadgesMinted() external view returns (uint256) {
        return _tokenIdCounter;
    }
    
    // ============ Internal Functions ============
    
    /**
     * @dev Create default badge types on deployment
     */
    function _createDefaultBadges() internal {
        // Badge 1: Early Adopter
        _badgeTypeCounter++;
        badgeTypes[1] = BadgeType({
            name: "Early Adopter",
            description: "One of the first users to create a QIE-ID",
            imageURI: "ipfs://QmEarlyAdopter",
            requiredScore: 10,
            active: true
        });
        
        // Badge 2: Verified Human
        _badgeTypeCounter++;
        badgeTypes[2] = BadgeType({
            name: "Verified Human",
            description: "Completed at least one social verification",
            imageURI: "ipfs://QmVerifiedHuman",
            requiredScore: 25,
            active: true
        });
        
        // Badge 3: Trust Builder
        _badgeTypeCounter++;
        badgeTypes[3] = BadgeType({
            name: "Trust Builder",
            description: "Achieved a trust score of 50 or higher",
            imageURI: "ipfs://QmTrustBuilder",
            requiredScore: 50,
            active: true
        });
        
        // Badge 4: Reputation Master
        _badgeTypeCounter++;
        badgeTypes[4] = BadgeType({
            name: "Reputation Master",
            description: "Achieved a trust score of 75 or higher",
            imageURI: "ipfs://QmReputationMaster",
            requiredScore: 75,
            active: true
        });
        
        // Badge 5: QIE Guardian
        _badgeTypeCounter++;
        badgeTypes[5] = BadgeType({
            name: "QIE Guardian",
            description: "Achieved maximum trust score of 90+",
            imageURI: "ipfs://QmQIEGuardian",
            requiredScore: 90,
            active: true
        });
        
        // Badge 6: GitHub Verified
        _badgeTypeCounter++;
        badgeTypes[6] = BadgeType({
            name: "GitHub Verified",
            description: "Successfully linked and verified GitHub account",
            imageURI: "ipfs://QmGitHubVerified",
            requiredScore: 0,
            active: true
        });
        
        // Badge 7: Twitter Verified
        _badgeTypeCounter++;
        badgeTypes[7] = BadgeType({
            name: "Twitter Verified",
            description: "Successfully linked and verified Twitter account",
            imageURI: "ipfs://QmTwitterVerified",
            requiredScore: 0,
            active: true
        });
        
        // Badge 8: Discord Verified
        _badgeTypeCounter++;
        badgeTypes[8] = BadgeType({
            name: "Discord Verified",
            description: "Successfully linked and verified Discord account",
            imageURI: "ipfs://QmDiscordVerified",
            requiredScore: 0,
            active: true
        });
    }
    
    // ============ Override Functions (Soulbound) ============
    
    /**
     * @dev Override to prevent transfers (soulbound)
     */
    function _update(
        address to,
        uint256 tokenId,
        address auth
    ) internal override returns (address) {
        address from = _ownerOf(tokenId);
        
        // Allow minting (from == address(0)) but prevent transfers
        if (from != address(0) && to != address(0)) {
            revert SoulboundToken();
        }
        
        return super._update(to, tokenId, auth);
    }
    
    /**
     * @dev Override to prevent approvals
     */
    function approve(address, uint256) public pure override(ERC721, IERC721) {
        revert SoulboundToken();
    }
    
    /**
     * @dev Override to prevent approvals for all
     */
    function setApprovalForAll(address, bool) public pure override(ERC721, IERC721) {
        revert SoulboundToken();
    }
    
    function tokenURI(uint256 tokenId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }
    
    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
