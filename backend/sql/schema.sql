CREATE DATABASE IF NOT EXISTS rets;
USE rets;

CREATE TABLE IF NOT EXISTS rets_property (
  id INT NOT NULL AUTO_INCREMENT,
  L_ListingID VARCHAR(255),
  L_DisplayId VARCHAR(255),
  L_Address VARCHAR(100),
  L_Zip VARCHAR(20),
  L_City VARCHAR(50),
  L_State VARCHAR(50),
  L_Class VARCHAR(50),
  L_Type_ VARCHAR(50),
  L_Keyword1 VARCHAR(50),
  L_Keyword2 INT,
  LM_Dec_3 DECIMAL(4,1),
  L_Keyword5 INT,
  L_SystemPrice INT,
  LM_Int2_3 INT,
  ListingContractDate DATE,
  LMD_MP_Latitude DECIMAL(18,15),
  LMD_MP_Longitude DECIMAL(19,15),
  L_Remarks MEDIUMTEXT,
  L_Photos LONGTEXT,
  L_Status VARCHAR(50),
  YearBuilt INT,
  StoriesTotal INT,
  Flooring VARCHAR(100),
  ViewYN VARCHAR(50),
  PoolPrivateYN VARCHAR(50),
  SubdivisionName VARCHAR(100),
  LM_char10_70 VARCHAR(50),
  PRIMARY KEY (id),
  KEY idx_L_ListingID (L_ListingID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS rets_openhouse (
  id INT NOT NULL AUTO_INCREMENT,
  L_ListingID VARCHAR(255) NOT NULL,
  L_DisplayId VARCHAR(255),
  OpenHouseDate DATE NOT NULL,
  OH_StartTime TIME NOT NULL,
  OH_EndTime TIME,
  all_data LONGTEXT,
  PRIMARY KEY (id),
  KEY idx_openhouse_listing_time (L_ListingID, OpenHouseDate, OH_StartTime)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
