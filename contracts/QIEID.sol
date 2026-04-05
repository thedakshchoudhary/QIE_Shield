// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

// Interface for QIEShield contract
interface IQIEShield {
    function createProfile(address user, uint256 qieIdTokenId) external;
}

/**
 * @title QIEID - Soulbound Identity Token
 * @notice Non-transferable identity NFT for the QIE ecosystem
 * @dev Implements ERC721 with transfer restrictions for soulbound functionality
 */
contract QIEID is ERC721, ERC721URIStorage, Ownable {
    // ============ State Variables ============
    uint256 private _tokenIdCounter;
    
    // Mapping from address to tokenId (one identity per address)
    mapping(address => uint256) public identityOf;
    
    // Mapping to check if address has minted
    mapping(address => bool) public hasMinted;
    
    // Base URI for metadata
    string private _baseTokenURI;
    
    // QIE-Shield contract address (can update scores)
    address public qieShieldContract;
    
    // ============ Events ============
    event IdentityMinted(address indexed owner, uint256 indexed tokenId, string uri);
    event QIEShieldContractSet(address indexed newContract);
    event BaseURIUpdated(string newBaseURI);
    
    // ============ Errors ============
    error AlreadyMinted();
    error SoulboundToken();
    error InvalidAddress();
    error NoIdentity();
    
    // ============ Constructor ============
    constructor() ERC721("QIE Identity", "QIEID") Ownable(msg.sender) {
        _baseTokenURI = "ipfs://";
    }
    
    // ============ External Functions ============
    
    /**
     * @notice Mint a new soulbound identity NFT
     * @param uri The metadata URI for the identity
     */
    function mintIdentity(string calldata uri) external {
        if (hasMinted[msg.sender]) revert AlreadyMinted();
        
        _tokenIdCounter++;
        uint256 newTokenId = _tokenIdCounter;
        
        hasMinted[msg.sender] = true;
        identityOf[msg.sender] = newTokenId;
        
        _safeMint(msg.sender, newTokenId);
        _setTokenURI(newTokenId, uri);
        
        // Auto-create profile in QIEShield contract
        if (qieShieldContract != address(0)) {
            try IQIEShield(qieShieldContract).createProfile(msg.sender, newTokenId) {} catch {}
        }
        
        emit IdentityMinted(msg.sender, newTokenId, uri);
    }
    
    /**
     * @notice Set the QIE-Shield contract address
     * @param _qieShield The address of the QIE-Shield contract
     */
    function setQIEShieldContract(address _qieShield) external onlyOwner {
        if (_qieShield == address(0)) revert InvalidAddress();
        qieShieldContract = _qieShield;
        emit QIEShieldContractSet(_qieShield);
    }
    
    /**
     * @notice Update the base URI for metadata
     * @param newBaseURI The new base URI
     */
    function setBaseURI(string calldata newBaseURI) external onlyOwner {
        _baseTokenURI = newBaseURI;
        emit BaseURIUpdated(newBaseURI);
    }
    
    // ============ View Functions ============
    
    /**
     * @notice Get the token ID for an address
     * @param owner The address to query
     * @return The token ID, or 0 if no identity
     */
    function getIdentityId(address owner) external view returns (uint256) {
        return identityOf[owner];
    }
    
    /**
     * @notice Check if an address has an identity
     * @param owner The address to check
     * @return True if the address has minted an identity
     */
    function hasIdentity(address owner) external view returns (bool) {
        return hasMinted[owner];
    }
    
    /**
     * @notice Get the total number of identities minted
     * @return The total count
     */
    function totalIdentities() external view returns (uint256) {
        return _tokenIdCounter;
    }
    
    // ============ Override Functions ============
    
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
     * @dev Override to prevent approvals (soulbound tokens can't be transferred)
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
    
    function _baseURI() internal view override returns (string memory) {
        return _baseTokenURI;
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
